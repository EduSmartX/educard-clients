import Foundation
import UIKit
import UserNotifications

/// Small push helpers React Native can't do itself: the app-icon badge, removing
/// delivered notifications once they're read in the app, and the native app version
/// (sent with the device registration). Used from src/features/notifications/push/push-helper.ts.
/// Registered with React Native by PushHelper.m (RCT_EXTERN_MODULE).
@objc(PushHelper)
class PushHelper: NSObject {
  @objc static func requiresMainQueueSetup() -> Bool { false }

  @objc func constantsToExport() -> [AnyHashable: Any]! {
    let info = Bundle.main.infoDictionary
    let version = info?["CFBundleShortVersionString"] as? String ?? ""
    let build = info?["CFBundleVersion"] as? String ?? ""
    return ["appVersion": build.isEmpty ? version : "\(version) (\(build))"]
  }

  /// Sets the app-icon badge (0 removes it).
  @objc func setBadgeCount(_ count: NSNumber) {
    let value = max(0, count.intValue)
    if #available(iOS 16.0, *) {
      UNUserNotificationCenter.current().setBadgeCount(value) { _ in }
    } else {
      DispatchQueue.main.async { UIApplication.shared.applicationIconBadgeNumber = value }
    }
  }

  /// Removes delivered notifications whose push carried one of these inbox ids
  /// (the notification_id data key).
  @objc func clearDelivered(_ ids: [String]) {
    let wanted = Set(ids)
    guard !wanted.isEmpty else { return }
    let center = UNUserNotificationCenter.current()
    center.getDeliveredNotifications { delivered in
      let identifiers = delivered
        .filter { notification in
          guard let id = notification.request.content.userInfo["notification_id"] as? String
          else { return false }
          return wanted.contains(id)
        }
        .map { $0.request.identifier }
      if !identifiers.isEmpty {
        center.removeDeliveredNotifications(withIdentifiers: identifiers)
      }
    }
  }

  /// Removes every delivered notification of the app (mark all read, sign-out).
  @objc func clearAllDelivered() {
    UNUserNotificationCenter.current().removeAllDeliveredNotifications()
  }
}
