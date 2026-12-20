import BackgroundTasks
import UIKit
import UserNotifications
import os

@MainActor
final class Alerts {
    private typealias JSON = [String: Any]
    private let center = UNUserNotificationCenter.current()
    // sideloading can change the bundle id without rewriting permitted task names
    private let identifier = (Bundle.main.object(forInfoDictionaryKey: "BGTaskSchedulerPermittedIdentifiers") as! [String])[0]
    private var scheduling: Task<Void, Never>?
    private var syncing = false
    private var removed = Set<String>()
    private var privacyRevision = 0

    func hidePreviews() {
        privacyRevision &+= 1
        center.removeAllPendingNotificationRequests()
        center.removeAllDeliveredNotifications()
    }

    func handle(_ name: String) async -> Any {
        switch name {
        case "notificationsAllowed":
            return await allowed()
        case "requestNotificationPermission":
            guard await activeID() != nil else { return false }
            if await center.notificationSettings().authorizationStatus == .denied {
                await UIApplication.shared.open(URL(string: UIApplication.openNotificationSettingsURLString)!)
                return false
            }
            do {
                let allowed = try await center.requestAuthorization(options: [.alert, .sound])
                if allowed { schedule() }
                return allowed
            } catch { return false }
        case "syncNow":
            guard let pid = await activeID() else { return failure("unavailable") }
            let result = await sync(manual: true)
            guard await activeID() == pid else { return failure("profileChanged") }
            return result
        default:
            return failure("unavailable")
        }
    }

    private func activeID() async -> String? {
        guard let profile = await Core.request(["cmd": "activeProfile"]) as? JSON else { return nil }
        return Policy.savedID(profile)
    }

    private func allowed() async -> Bool {
        switch await center.notificationSettings().authorizationStatus {
        case .authorized, .provisional, .ephemeral: return true
        default: return false
        }
    }

    func register() {
        BGTaskScheduler.shared.register(forTaskWithIdentifier: identifier, using: .main) { task in
            MainActor.assumeIsolated { self.refresh(task) }
        }
    }

    func schedule() {
        scheduling?.cancel()
        scheduling = Task {
            let policy = await Policy()
            guard !Task.isCancelled else { return }
            // An inaccessible vault isn't an empty account list. Retry at the next refresh.
            if let policy, !policy.saved.contains(where: policy.enabled) {
                BGTaskScheduler.shared.cancel(taskRequestWithIdentifier: identifier)
                return
            }
            let minutes = policy?.settings["syncMinutes"] as? Int ?? 30
            let request = BGAppRefreshTaskRequest(identifier: identifier)
            request.earliestBeginDate = Date(timeIntervalSinceNow: Double(max(15, minutes)) * 60)
            do { try BGTaskScheduler.shared.submit(request) }
            catch { Logger().error("Background refresh scheduling failed: \(error.localizedDescription)") }
        }
    }

    private func refresh(_ task: BGTask) {
        schedule()
        // A Rust request can outlive the background allowance. Finish exactly once, even then.
        var pending: BGTask? = task
        func finish(_ success: Bool) {
            pending?.expirationHandler = nil
            pending?.setTaskCompleted(success: success)
            pending = nil
        }
        let work = Task {
            await scheduling?.value
            guard !Task.isCancelled else { return }
            let result = await sync(manual: false)
            finish(result["ok"] as? Bool == true)
        }
        task.expirationHandler = {
            Task { @MainActor in
                work.cancel()
                finish(false)
            }
        }
    }

    func clear(_ pid: String) {
        if syncing { removed.insert(pid) }
        Task {
            let prefix = pid + ":"
            let pending = await center.pendingNotificationRequests().compactMap { $0.identifier.hasPrefix(prefix) ? $0.identifier : nil }
            if !pending.isEmpty { center.removePendingNotificationRequests(withIdentifiers: pending) }
            let delivered = await center.deliveredNotifications().compactMap {
                $0.request.identifier.hasPrefix(prefix) ? $0.request.identifier : nil
            }
            if !delivered.isEmpty { center.removeDeliveredNotifications(withIdentifiers: delivered) }
        }
    }

    private func sync(manual: Bool) async -> JSON {
        guard !syncing else { return ["ok": false] }
        syncing = true
        defer { syncing = false; removed.removeAll() }
        let revision = privacyRevision
        let permitted = await allowed()
        guard !Task.isCancelled, let result = await Core.request([
            "cmd": "sync", "manual": manual, "briefingAllowed": permitted
        ]) as? JSON else { return ["ok": false] }
        var posted = 0
        if permitted, !Task.isCancelled, let items = result["notifications"] as? [JSON], !items.isEmpty,
           let policy = await Policy(), await allowed(), revision == privacyRevision {
            posted = await post(items, policy, revision)
        }
        return ["ok": result["ok"] as? Bool == true, "notified": posted, "error": result["error"] as? String ?? ""]
    }

    private func post(_ items: [JSON], _ policy: Policy, _ revision: Int) async -> Int {
        let now = Date(), calendar = Calendar.current
        let time = String(format: "%02d:%02d", calendar.component(.hour, from: now), calendar.component(.minute, from: now))
        var count = 0
        for item in items {
            if Task.isCancelled || revision != privacyRevision { break }
            guard let pid = item["profile"] as? String, !removed.contains(pid),
                  let channel = item["channel"] as? String, let id = item["id"] as? String,
                  let route = item["route"] as? String, route.hasPrefix("#/"),
                  policy.allows(item, channel, pid, time) else { continue }
            let content = UNMutableNotificationContent()
            if policy.mod("appLock") || item["private"] as? Bool == true {
                content.title = "Baka"
                switch policy.settings["language"] as? String {
                case "cs": content.body = "Otevřete Baku pro podrobnosti."
                case "uk": content.body = "Відкрийте Baka, щоб переглянути подробиці."
                case "vi": content.body = "Mở Baka để xem chi tiết."
                default: content.body = "Open Baka for details."
                }
            } else {
                content.title = item["title"] as? String ?? "Baka"
                content.body = item["text"] as? String ?? ""
            }
            let preset = item["preset"] as? String
            if channel == "system" || (policy.mod("notificationRules") && (preset == "silent" || preset == "vibrate")) {
                content.interruptionLevel = .passive
            } else {
                content.sound = .default
            }
            content.threadIdentifier = pid
            content.userInfo = ["route": route + (route.contains("?") ? "&" : "?") + "pid=" + pid]
            let request = UNNotificationRequest(identifier: pid + ":" + id, content: content, trigger: nil)
            do { try await center.add(request) }
            catch { Logger().error("Local notification failed: \(error.localizedDescription)"); continue }
            if removed.contains(pid) || revision != privacyRevision {
                center.removePendingNotificationRequests(withIdentifiers: [request.identifier])
                center.removeDeliveredNotifications(withIdentifiers: [request.identifier])
            } else { count += 1 }
        }
        return count
    }

    // Rust applies templates, mutes and ordered rules. Recheck account and delivery settings after sync.
    private struct Policy {
        static let feeds = ["timetable", "marks", "komens", "homework", "events", "classification",
                            "measures", "payments", "homeworkReminder", "eventReminder"]
        let saved: Set<String>
        let settings: JSON
        let defaults: JSON

        static func savedID(_ profile: JSON) -> String? {
            guard profile["oneTime"] as? Bool == false, let id = profile["id"] as? String,
                  id.utf8.count == 16, id.utf8.allSatisfy({ (48...57).contains($0) || (97...102).contains($0) }) else { return nil }
            return id
        }

        init?() async {
            guard let profiles = await Core.request(["cmd": "profiles"]) as? [JSON],
                  let settings = await Core.request(["cmd": "settings"]) as? JSON,
                  let defaults = settings["notify"] as? JSON else { return nil }
            self.saved = Set(profiles.lazy.compactMap(Self.savedID))
            self.settings = settings
            self.defaults = defaults
        }

        func mod(_ key: String) -> Bool {
            settings["mod.safeMode"] as? Bool != true && settings["mod." + key] as? Bool == true
        }

        func value(_ key: String, _ pid: String) -> Any? {
            (settings["notify." + pid] as? JSON)?[key] ?? defaults[key]
        }

        func enabled(_ pid: String) -> Bool {
            mod("tomorrowBriefing") || Self.feeds.contains { value($0, pid) as? Bool == true }
        }

        func allows(_ item: JSON, _ channel: String, _ pid: String, _ time: String) -> Bool {
            guard saved.contains(pid), !mod("privacy") || item["private"] as? Bool == true,
                  channel != "marks" || !mod("gradeSpoilers") || item["redacted"] as? Bool == true else { return false }
            if value("quiet", pid) as? Bool == true,
               let from = value("quietFrom", pid) as? String, let to = value("quietTo", pid) as? String {
                if from > to ? (time >= from || time < to) : (time >= from && time < to) { return false }
            }
            switch channel {
            case "system": return enabled(pid)
            case "tomorrowBriefing": return mod(channel)
            default: return Self.feeds.contains(channel) && value(channel, pid) as? Bool == true
            }
        }
    }
}
