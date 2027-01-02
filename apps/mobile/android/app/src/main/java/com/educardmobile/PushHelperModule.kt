package com.educardmobile

import android.app.NotificationManager
import android.content.Context
import android.os.Build
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.uimanager.ViewManager

/**
 * Small push helpers React Native can't do itself: removing delivered notifications once
 * they're read in the app, and the native app version (sent with the device registration).
 * The badge is a no-op: Android launchers show their own dot. Used from
 * src/features/notifications/push/push-helper.ts.
 */
class PushHelperModule(private val context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {

  override fun getName() = "PushHelper"

  override fun getConstants(): Map<String, Any> = mapOf("appVersion" to appVersion())

  private fun appVersion(): String =
    try {
      val info = context.packageManager.getPackageInfo(context.packageName, 0)
      val code =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) info.longVersionCode
        else @Suppress("DEPRECATION") info.versionCode.toLong()
      "${info.versionName} ($code)"
    } catch (_: Exception) {
      ""
    }

  private fun manager(): NotificationManager? =
    context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager

  @ReactMethod
  fun setBadgeCount(@Suppress("UNUSED_PARAMETER") count: Double) = Unit

  /** FCM shows a push with the tag the backend sets: the inbox id (notification_id). */
  @ReactMethod
  fun clearDelivered(ids: ReadableArray) {
    val manager = manager() ?: return
    val wanted = (0 until ids.size()).mapNotNull { ids.getString(it) }.toSet()
    if (wanted.isEmpty()) return
    manager.activeNotifications
      .filter { it.tag != null && it.tag in wanted }
      .forEach { manager.cancel(it.tag, it.id) }
  }

  @ReactMethod
  fun clearAllDelivered() {
    manager()?.cancelAll()
  }
}

class PushHelperPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
    listOf(PushHelperModule(context))

  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
