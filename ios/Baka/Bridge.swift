import SafariServices
import WebKit

extension BakaController: WKScriptMessageHandlerWithReply {
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.webView === web, message.frameInfo.isMainFrame, trusted(message.frameInfo.request.url),
              accessible, let body = message.body as? [Any], body.count == 2,
              let name = body[0] as? String, let args = body[1] as? [String] else {
            replyHandler(nil, "Unavailable")
            return
        }
        Task {
            let response = await dispatch(name, args)
            replyHandler(response, nil)
        }
    }

    private func dispatch(_ name: String, _ a: [String]) async -> Any {
        let app = BakaApp.shared
        switch (name, a.count) {
        case ("pageReady", 0):
            pageReady()
            return true
        case ("pageFailed", 0):
            pageFailed()
            return true
        case ("homeActions", 1):
            guard let labels = object(a[0]) else { return false }
            app.setShortcuts(labels)
            return true
        case ("backgroundRefresh", 0):
            return UIApplication.shared.backgroundRefreshStatus == .available
        case ("openAppSettings", 0):
            return await UIApplication.shared.open(URL(string: UIApplication.openSettingsURLString)!)
        case ("call", 4):
            return await Core.request(["cmd": name, "method": a[0].uppercased(), "path": a[1], "body": a[2], "opts": a[3]])
        case ("peek", 4):
            var cmd: [String: Any] = ["cmd": name, "method": a[0].uppercased(), "path": a[1], "body": a[2]]
            if !a[3].isEmpty { cmd["pid"] = a[3] }
            return await Core.request(cmd)
        case ("login", 5):
            let answer = await Core.request(["cmd": name, "url": a[0], "username": a[1], "password": a[2],
                                             "schoolName": a[3], "oneTime": a[4] == "true"])
            if (answer as? [String: Any])?["ok"] as? Bool == true {
                files.invalidate()
                if a[4] != "true" { app.alerts.schedule() }
            }
            return answer
        case ("publicGet", 1):
            return await Core.request(["cmd": name, "url": a[0]])
        case ("excuseWriter", 3):
            guard let data = object(a[2]) else { return failure("invalid_input") }
            return await Core.request(["cmd": name, "action": a[0], "pid": a[1], "data": data])
        case ("activeProfile", 0), ("profiles", 0):
            return await Core.request(["cmd": name])
        case ("switchProfile", 1), ("removeProfile", 1):
            guard await Core.request(["cmd": name, "pid": a[0]]) as? Bool == true else { return false }
            files.invalidate()
            if name == "removeProfile" {
                app.alerts.clear(a[0])
                if Core.run(["cmd": "activeProfile"]) is NSNull { app.setShortcuts([:]) }
                app.alerts.schedule()
            }
            return true
        case ("settings", 0):
            guard var settings = await Core.request(["cmd": name]) as? [String: Any] else { return failure("unavailable") }
            settings["appIcon"] = UIApplication.shared.alternateIconName ?? "anime"
            return settings
        case ("setSetting", 2):
            let key = a[0]
            if key == "mod.appLock" || key == "mod.safeMode" { return failure("authentication required") }
            if key == "appIcon" { return await changeIcon(a[1]) }
            let result = await Core.request(["cmd": name, "key": key, "valueJson": a[1]])
            if (result as? [String: Any])?["ok"] as? Bool == true {
                if (key == "mod.privacy" || key == "mod.gradeSpoilers") && a[1] == "true" { app.alerts.hidePreviews() }
                if key == "syncMinutes" || key.hasPrefix("notify") || key == "mod.tomorrowBriefing" { app.alerts.schedule() }
            }
            return result
        case ("setThemeColors", 1):
            guard let colors = object(a[0]) else { return failure("invalid_input") }
            applyChrome(colors)
            return await Core.request(["cmd": name, "colors": colors])
        case ("editingField", 1):
            setEditingField(a[0] == "true")
            return true
        case ("insets", 0): return insets
        case ("launchRoute", 0):
            defer { app.pendingRoute = "" }
            return app.pendingRoute
        case ("appLock", 1): return await changeLock(a[0])
        case ("appInfo", 0):
            let info = Bundle.main.infoDictionary ?? [:]
            return ["versionCode": info["CFBundleVersion"] as? String ?? "", "versionName": info["CFBundleShortVersionString"] as? String ?? "",
                    "sdk": UIDevice.current.systemVersion, "device": UIDevice.current.model]
        case ("openWeb", 2), ("openExternal", 1):
            return await open(a[0], external: name == "openExternal")
        case ("haptic", 1):
            if a[0] == "confirm" || a[0] == "reject" {
                UINotificationFeedbackGenerator().notificationOccurred(a[0] == "confirm" ? .success : .error)
            } else { UISelectionFeedbackGenerator().selectionChanged() }
            return true
        case ("syncNow", 0), ("notificationsAllowed", 0), ("requestNotificationPermission", 0):
            return await app.alerts.handle(name)
        case ("calendar", 3), ("addToCalendar", 7):
            return await calendar.handle(name, a, from: self)
        case ("download", 4), ("vault", 4), ("pickAndUpload", 3), ("openUri", 2), ("shareUri", 2),
             ("share", 1), ("pickImage", 0), ("pickStyle", 1), ("transferFile", 1), ("timetableImage", 3):
            return await files.handle(name, a, from: self)
        default: return failure("unsupported")
        }
    }

    private func object(_ text: String) -> [String: Any]? {
        try? JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: Any]
    }

    private func changeIcon(_ json: String) async -> [String: Any] {
        let app = UIApplication.shared
        guard let id = try? JSONDecoder().decode(String.self, from: Data(json.utf8)),
              let icons = Bundle.main.object(forInfoDictionaryKey: "CFBundleIcons") as? [String: Any],
              let alternatives = icons["CFBundleAlternateIcons"] as? [String: Any],
              id == "anime" || alternatives[id] != nil, app.supportsAlternateIcons else { return failure("unsupported") }
        do {
            let next = id == "anime" ? nil : id
            if app.alternateIconName != next { try await app.setAlternateIconName(next) }
            return ["ok": true]
        } catch { return failure(error.localizedDescription) }
    }

    private func open(_ raw: String, external: Bool) async -> Bool {
        guard var link = URLComponents(string: raw), let scheme = link.scheme?.lowercased(),
              link.user == nil, link.password == nil else { return false }
        if ["http", "https"].contains(scheme) {
            guard let host = link.host, !host.isEmpty else { return false }
            if !external { link.scheme = "https" }
        } else if !external || !["tel", "mailto"].contains(scheme) { return false }
        guard let url = link.url else { return false }
        if external { return await UIApplication.shared.open(url) }
        guard presentedViewController == nil else { return false }
        present(SFSafariViewController(url: url), animated: true)
        return true
    }
}
