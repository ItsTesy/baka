import UIKit
import UserNotifications

@main
final class BakaApp: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    static var shared: BakaApp { UIApplication.shared.delegate as! BakaApp }
    let alerts = Alerts()
    var ready = false
    weak var controller: BakaController?
    var pendingRoute = ""

    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        alerts.register()
        ready = Core.start()
        return true
    }

    private static let actions = [
        ("#/rozvrh", "calendar"), ("#/znamky", "chart.bar.fill"),
        ("#/komens", "envelope.fill"), ("#/ukoly", "checklist")
    ]

    func setShortcuts(_ labels: [String: Any]) {
        UIApplication.shared.shortcutItems = Self.actions.compactMap { route, symbol in
            guard let title = labels[route] as? String, !title.isEmpty else { return nil }
            return UIApplicationShortcutItem(type: route, localizedTitle: title, localizedSubtitle: nil,
                icon: UIApplicationShortcutIcon(systemImageName: symbol), userInfo: nil)
        }
    }

    @discardableResult
    func openShortcut(_ item: UIApplicationShortcutItem) -> Bool {
        guard Self.actions.contains(where: { $0.0 == item.type }) else { return false }
        pendingRoute = item.type
        controller?.deliverRoute()
        return true
    }

    func receive(_ response: UNNotificationResponse) {
        guard let route = response.notification.request.content.userInfo["route"] as? String,
              route.hasPrefix("#/") else { return }
        pendingRoute = route
        controller?.deliverRoute()
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse) async {
        receive(response)
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions {
        [.banner, .list, .sound]
    }
}

final class BakaScene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private let controller = BakaController()

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let app = BakaApp.shared
        app.controller = controller
        if let response = options.notificationResponse { app.receive(response) }
        if let shortcut = options.shortcutItem { app.openShortcut(shortcut) }
        let window = UIWindow(windowScene: scene)
        self.window = window
        window.rootViewController = controller
        window.makeKeyAndVisible()
    }

    func windowScene(_ windowScene: UIWindowScene, performActionFor shortcutItem: UIApplicationShortcutItem,
                     completionHandler: @escaping (Bool) -> Void) {
        completionHandler(BakaApp.shared.openShortcut(shortcutItem))
    }

    func sceneDidBecomeActive(_ scene: UIScene) { controller.activate() }
    func sceneWillResignActive(_ scene: UIScene) { controller.cover() }

    func sceneDidEnterBackground(_ scene: UIScene) {
        controller.background()
        if BakaApp.shared.ready { BakaApp.shared.alerts.schedule() }
    }

    func sceneDidDisconnect(_ scene: UIScene) { controller.close() }
}
