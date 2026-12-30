package com.educardmobile

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Build
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    createNotificationChannels()
    loadReactNative(this)
  }

  /**
   * Push channels the backend names (educard_general, educard_security), so people can
   * mute school updates in system settings and still get security alerts.
   */
  private fun createNotificationChannels() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = getSystemService(NotificationManager::class.java) ?: return
    manager.createNotificationChannels(
      listOf(
        NotificationChannel(
          "educard_general",
          getString(R.string.channel_general_name),
          NotificationManager.IMPORTANCE_DEFAULT,
        ).apply { description = getString(R.string.channel_general_description) },
        NotificationChannel(
          "educard_security",
          getString(R.string.channel_security_name),
          NotificationManager.IMPORTANCE_HIGH,
        ).apply { description = getString(R.string.channel_security_description) },
      ),
    )
  }
}
