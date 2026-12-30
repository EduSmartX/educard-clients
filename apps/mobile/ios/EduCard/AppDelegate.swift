import UIKit
import FirebaseCore
import React
import React_RCTAppDelegate
import ReactAppDependencyProvider

/// Module name registered in index.js (AppRegistry.registerComponent).
private let reactModuleName = "EducardMobile"

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
  // Libraries still read UIApplication.shared.delegate.window (e.g. @react-native-firebase/messaging
  // at launch), so keep it and point it at the scene's window once SceneDelegate creates it.
  var window: UIWindow?
  var reactNativeDelegate: ReactNativeDelegate?
  var reactNativeFactory: RCTReactNativeFactory?

  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    // Must run before React Native starts so @react-native-firebase finds the
    // default app (configured from GoogleService-Info.plist, which the "Copy Firebase
    // config" build phase adds for this build's APP_ENV). Without it push stays off.
    if Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist") != nil {
      FirebaseApp.configure()
    }

    let delegate = ReactNativeDelegate()
    let factory = RCTReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

    reactNativeDelegate = delegate
    reactNativeFactory = factory

    // The window and React Native start in SceneDelegate: apps built with the iOS 27 SDK
    // must use the UIScene life cycle or they fail to launch.
    return true
  }
}

/// Owns the app window (UIApplicationSceneManifest in Info.plist points here).
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard
      let windowScene = scene as? UIWindowScene,
      let appDelegate = UIApplication.shared.delegate as? AppDelegate,
      let factory = appDelegate.reactNativeFactory
    else { return }

    let window = UIWindow(windowScene: windowScene)
    self.window = window
    appDelegate.window = window
    factory.startReactNative(
      withModuleName: reactModuleName,
      in: window,
      initialProperties: [:],
      launchOptions: launchOptions(from: connectionOptions)
    )
  }

  // Links that open the running app go to React Native's Linking (see src/lib/app-links.ts):
  // educard://… custom-scheme links ...
  func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    guard let context = URLContexts.first else { return }
    RCTLinkingManager.application(UIApplication.shared, open: context.url, options: [:])
  }

  // ... and Universal Links: a scanned shipment QR (https://<backend>/shipments/<token>/)
  // opens the app when it is installed (domains in EduCard.entitlements).
  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    RCTLinkingManager.application(
      UIApplication.shared,
      continue: userActivity,
      restorationHandler: { _ in }
    )
  }

  /// A link that cold-starts the app arrives in the connection options, not in the app's
  /// launch options; pass it on in the keys Linking.getInitialURL() reads.
  private func launchOptions(
    from connectionOptions: UIScene.ConnectionOptions
  ) -> [UIApplication.LaunchOptionsKey: Any] {
    if let url = connectionOptions.urlContexts.first?.url {
      return [.url: url]
    }
    if let activity = connectionOptions.userActivities.first(where: {
      $0.activityType == NSUserActivityTypeBrowsingWeb
    }) {
      let activityDictionary: [String: Any] = [
        UIApplication.LaunchOptionsKey.userActivityType.rawValue: activity.activityType,
        "UIApplicationLaunchOptionsUserActivityKey": activity,
      ]
      return [.userActivityDictionary: activityDictionary]
    }
    return [:]
  }
}

class ReactNativeDelegate: RCTDefaultReactNativeFactoryDelegate {
  override func sourceURL(for bridge: RCTBridge) -> URL? {
    self.bundleURL()
  }

  override func bundleURL() -> URL? {
#if DEBUG
    return RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#else
    return Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
  }
}
