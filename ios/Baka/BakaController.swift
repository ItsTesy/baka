import LocalAuthentication
import UIKit
import WebKit

final class BakaController: UIViewController, WKNavigationDelegate {
    private let entry = Bundle.main.bundleURL.appending(path: "assets/index.html")
    let files = BakaFiles()
    let calendar = CalendarExport()
    private(set) var web: WKWebView?
    private var requiresUnlock = false
    private var authenticated = false
    private var challenge: LAContext?
    private var loaded = false
    private var sentInsets: NSDictionary?
    private var active = false
    private var resumed = false
    private var initialized = false
    private let shield = UIView()
    private let retry = UIButton(configuration: .filled())
    private var barStyle = UIStatusBarStyle.default
    override var preferredStatusBarStyle: UIStatusBarStyle { barStyle }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        shield.backgroundColor = .systemBackground
        shield.accessibilityViewIsModal = true
        retry.translatesAutoresizingMaskIntoConstraints = false
        retry.configuration?.title = "Unlock Baka"
        retry.addTarget(self, action: #selector(activate), for: .touchUpInside)
        shield.addSubview(retry)
        NSLayoutConstraint.activate([
            retry.centerXAnchor.constraint(equalTo: shield.centerXAnchor),
            retry.centerYAnchor.constraint(equalTo: shield.centerYAnchor),
            retry.widthAnchor.constraint(lessThanOrEqualTo: shield.readableContentGuide.widthAnchor),
            retry.heightAnchor.constraint(greaterThanOrEqualToConstant: 44)
        ])
        let back = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(swipeBack(_:)))
        back.edges = .left
        view.addGestureRecognizer(back)
        registerForTraitChanges([UITraitUserInterfaceStyle.self, UITraitPreferredContentSizeCategory.self]) {
            (controller: BakaController, _: UITraitCollection) in controller.updateInsets()
        }
        NotificationCenter.default.addObserver(self, selector: #selector(updateInsets),
            name: UIAccessibility.reduceMotionStatusDidChangeNotification, object: nil)
    }

    private func showShield() {
        guard let window = view.window else { return }
        shield.frame = window.bounds
        shield.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        window.addSubview(shield)
    }

    @objc func activate() {
        active = true
        guard challenge == nil else { return }
        if !initialized {
            let app = BakaApp.shared
            if !app.ready { app.ready = Core.start() }
            guard app.ready, let settings = Core.run(["cmd": "settings"]) as? [String: Any], settings["notify"] != nil else {
                retry.configuration?.title = "Can’t open private storage. Retry"
                showShield()
                return
            }
            requiresUnlock = settings["mod.appLock"] as? Bool == true && settings["mod.safeMode"] as? Bool != true
            retry.configuration?.title = "Unlock Baka"
            initialized = true
        }
        if requiresUnlock && !authenticated {
            showShield()
            Task {
                guard await authenticate("Unlock Baka") else { return }
                authenticated = true
                if active { reveal() }
            }
        } else { reveal() }
    }

    private func reveal() {
        shield.removeFromSuperview()
        if web == nil {
            let config = WKWebViewConfiguration()
            config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "baka")
            let browser = WKWebView(frame: .zero, configuration: config)
            web = browser
            browser.navigationDelegate = self
            browser.isOpaque = false
            browser.allowsLinkPreview = false
            browser.scrollView.contentInsetAdjustmentBehavior = .never
            browser.scrollView.keyboardDismissMode = .onDrag
            browser.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(browser)
            view.keyboardLayoutGuide.usesBottomSafeArea = false
            NSLayoutConstraint.activate([
                browser.topAnchor.constraint(equalTo: view.topAnchor),
                browser.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor),
                browser.leadingAnchor.constraint(equalTo: view.leadingAnchor),
                browser.trailingAnchor.constraint(equalTo: view.trailingAnchor)
            ])
            browser.loadFileURL(entry, allowingReadAccessTo: entry.deletingLastPathComponent())
        } else if !loaded && web?.isLoading == false {
            web?.loadFileURL(entry, allowingReadAccessTo: entry.deletingLastPathComponent())
        } else if loaded {
            deliverRoute()
            if resumed { web?.evaluateJavaScript("window.BK?.onResume?.()", completionHandler: nil) }
            updateInsets()
        }
        resumed = false
    }

    func cover() {
        active = false
        if loaded { web?.evaluateJavaScript("window.BK?.events.emit('pause')", completionHandler: nil) }
        showShield()
    }

    func background() {
        resumed = true
        authenticated = false
        challenge?.invalidate()
        challenge = nil
        if requiresUnlock {
            files.invalidate()
            presentedViewController?.dismiss(animated: false)
        }
    }

    func close() {
        challenge?.invalidate()
        files.invalidate()
        web?.configuration.userContentController.removeScriptMessageHandler(forName: "baka", contentWorld: .page)
        web?.removeFromSuperview()
        web = nil
        loaded = false
        shield.removeFromSuperview()
        _ = Core.run(["cmd": "endOneTime"])
    }

    private func authenticate(_ reason: String) async -> Bool {
        guard challenge == nil, active else { return false }
        let context = LAContext()
        challenge = context
        let success = try? await context.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason)
        guard context === challenge else { return false }
        challenge = nil
        return success == true
    }

    func changeLock(_ action: String) async -> Any {
        let cancelled = ["ok": false, "cancelled": true]
        if action == "lock" && requiresUnlock {
            authenticated = false
            showShield()
            activate()
            return ["ok": true]
        }
        let safe = action == "pause" || action == "resume"
        guard (safe || action == "enable" || action == "disable"), challenge == nil,
              let settings = await Core.request(["cmd": "settings"]) as? [String: Any],
              settings["login.oneTime"] == nil, safe || settings["mod.safeMode"] as? Bool != true,
              let account = await Core.request(["cmd": "activeProfile"]) as? [String: Any],
              let pid = account["id"] as? String, account["oneTime"] as? Bool == false else { return failure("unavailable") }
        let enabled = settings["mod.appLock"] as? Bool == true
        if !safe || enabled {
            let approved = await authenticate("Change Baka’s app lock")
            if active && accessible { reveal() }
            guard approved else { return cancelled }
        }
        guard let current = Core.run(["cmd": "activeProfile"]) as? [String: Any], current["id"] as? String == pid else { return cancelled }
        let on = action == "enable" || action == "pause"
        let result = Core.run(["cmd": "setSetting", "key": safe ? "mod.safeMode" : "mod.appLock", "value": on])
        if (result as? [String: Any])?["ok"] as? Bool == true {
            requiresUnlock = safe ? (enabled && !on) : on
            authenticated = requiresUnlock
            BakaApp.shared.alerts.schedule()
        }
        return result
    }

    var accessible: Bool { initialized && (!requiresUnlock || authenticated) }

    func trusted(_ url: URL?) -> Bool {
        guard let url, url.isFileURL, url.host?.isEmpty != false, url.query == nil else { return false }
        return url.standardizedFileURL.path == entry.standardizedFileURL.path
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.targetFrame?.isMainFrame == true && trusted(action.request.url) ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loaded = true
        updateInsets()
        deliverRoute()
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        files.invalidate()
        loaded = false
        if active && accessible { webView.loadFileURL(entry, allowingReadAccessTo: entry.deletingLastPathComponent()) }
    }

    func deliverRoute() {
        guard active && accessible && loaded, !BakaApp.shared.pendingRoute.isEmpty else { return }
        let route = BakaApp.shared.pendingRoute
        BakaApp.shared.pendingRoute = ""
        web?.callAsyncJavaScript("BK.onRoute(route)", arguments: ["route": route], in: nil, in: .page, completionHandler: nil)
    }

    @objc private func swipeBack(_ gesture: UIScreenEdgePanGestureRecognizer) {
        guard gesture.state == .ended, accessible, gesture.translation(in: view).x > 64 else { return }
        web?.evaluateJavaScript("window.BK?.onBack?.()", completionHandler: nil)
    }

    var insets: [String: Any] {
        let safe = view.safeAreaInsets
        let keyboard = view.keyboardLayoutGuide.layoutFrame.height > safe.bottom
        return ["top": safe.top, "left": safe.left, "right": safe.right, "bottom": keyboard ? 0 : safe.bottom,
                "keyboard": keyboard, "reduceMotion": UIAccessibility.isReduceMotionEnabled,
                "fontScale": UIFont.preferredFont(forTextStyle: .body, compatibleWith: traitCollection).pointSize / 17,
                "nightMode": traitCollection.userInterfaceStyle == .dark]
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        updateInsets()
    }

    @objc private func updateInsets() {
        guard loaded && accessible else { return }
        let values = insets
        guard sentInsets?.isEqual(to: values) != true else { return }
        sentInsets = values as NSDictionary
        web?.callAsyncJavaScript("window.BK?.onInsets?.(values)", arguments: ["values": values], in: nil, in: .page, completionHandler: nil)
    }

    func applyChrome(_ colors: [String: Any]) {
        barStyle = colors["dark"] as? Bool == true ? .lightContent : .darkContent
        setNeedsStatusBarAppearanceUpdate()
        if let hex = colors["bg"] as? String, hex.count == 7, let rgb = UInt32(hex.dropFirst(), radix: 16) {
            view.backgroundColor = UIColor(red: CGFloat(rgb >> 16) / 255, green: CGFloat((rgb >> 8) & 255) / 255,
                                           blue: CGFloat(rgb & 255) / 255, alpha: 1)
        }
    }
}
