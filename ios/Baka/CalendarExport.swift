import CryptoKit
import EventKit
import EventKitUI
import UIKit

@MainActor final class CalendarExport: NSObject, @MainActor EKEventEditViewDelegate {
    private static let school = SchoolCalendar()

    func handle(_ name: String, _ args: [String], from host: UIViewController) async -> Any {
        if name == "calendar", args.count == 3 {
            return await Self.school.call(args[0], pid: args[1], json: args[2])
        }
        guard name == "addToCalendar", args.count == 7,
              let start = Int64(args[3]), let end = Int64(args[4]),
              start >= 0, end >= start, end < 253402300800000,
              let allDay = Bool(args[5]), !args[6].isEmpty,
              let profile = await Core.request(["cmd": "activeProfile"]) as? [String: Any],
              profile["id"] as? String == args[6], profile["oneTime"] as? Bool == false,
              host.viewIfLoaded?.window != nil, host.presentedViewController == nil else { return false }

        // The iOS 17 editor saves on the user's behalf without granting Baka calendar access.
        let store = EKEventStore()
        let event = EKEvent(eventStore: store)
        event.title = args[0]
        event.notes = args[1]
        event.location = args[2]
        event.isAllDay = allDay
        event.startDate = Date(timeIntervalSince1970: Double(start) / 1000)
        event.endDate = Date(timeIntervalSince1970: Double(end) / 1000)
        let editor = EKEventEditViewController()
        editor.eventStore = store
        editor.event = event
        editor.editViewDelegate = self
        host.present(editor, animated: true)
        return true
    }

    func eventEditViewController(_ controller: EKEventEditViewController, didCompleteWith action: EKEventEditViewAction) {
        controller.dismiss(animated: true)
    }
}

private actor SchoolCalendar {
    private typealias Object = [String: Any]
    private struct Payload: Decodable {
        let id, token, sources, today: String?
        let automatic: Bool?
        let days: [String]?
        let events: [Item]?
    }
    private struct Item: Decodable {
        let source, key, title, location: String
        let start, end: Int64
    }
    private struct Entry {
        let item: Item
        let start, end: Date
        let allDay: Bool
    }

    private let store = EKEventStore()

    private func allowed(_ action: String, _ pid: String, _ payload: Payload) -> Bool {
        guard !pid.isEmpty, let profile = Core.run(["cmd": "activeProfile"]) as? Object,
              profile["id"] as? String == pid, profile["oneTime"] as? Bool == false,
              let settings = Core.run(["cmd": "settings"]) as? Object,
              settings["mod.calendarExport"] as? Bool == true,
              settings["mod.safeMode"] as? Bool != true, settings["mod.privacy"] as? Bool != true,
              let cached = Core.run(["cmd": "peek", "pid": pid, "method": "GET", "path": "/api/3/user", "body": ""]) as? Object,
              let body = cached["body"] as? String,
              let user = try? JSONSerialization.jsonObject(with: Data(body.utf8)) as? Object,
              (user["UserType"] as? String ?? profile["userType"] as? String)?.lowercased() == "student",
              let modules = user["EnabledModules"] as? [Object] else { return false }
        func right(_ module: String, _ name: String) -> Bool {
            modules.contains {
                ($0["Module"] as? String)?.lowercased() == module && ($0["Rights"] as? [String])?.contains(name) == true
            }
        }
        let timetable = right("timetable", "ShowTimetable")
        let homework = right("homeworks", "ShowHomeworks") || right("homework", "ShowHomeworks")
        guard timetable || homework else { return false }
        if action == "permission" || action == "list" { return true }
        guard let config = settings["pluginData.calendarExport.\(pid)"] as? Object,
              let calendar = config["calendar"] as? Object,
              let id = payload.id, let token = payload.token,
              calendar["id"] as? String == id, calendar["token"] as? String == token else { return false }
        let auto = config["auto"] as? Bool == true
        if action == "remove" { return !auto }
        guard action == "sync", let automatic = payload.automatic, !automatic || auto,
              let selected = config["sources"] as? String, let sources = payload.sources, !sources.isEmpty else { return false }
        let available = (timetable ? "LT" : "") + (homework ? "H" : "") + (settings["mod.assessmentPlan"] as? Bool == true ? "P" : "")
        return sources == available.filter { selected.contains($0) }
    }

    private func hash(_ text: String) -> String {
        Data(SHA256.hash(data: Data(text.utf8))).base64EncodedString().replacingOccurrences(of: "/", with: "_")
    }

    private func token(_ calendar: EKCalendar) -> String? {
        guard calendar.allowsContentModifications, calendar.allowedEntityTypes.contains(.event),
              let source = calendar.source else { return nil }
        return hash(source.sourceIdentifier + ":" + calendar.calendarIdentifier)
    }

    func call(_ action: String, pid: String, json: String) async -> [String: Any] {
        guard let payload = try? JSONDecoder().decode(Payload.self, from: Data(json.utf8)) else { return failure("invalid_input") }
        guard allowed(action, pid, payload) else { return failure("profile_changed") }
        if action == "permission" {
            guard (try? await store.requestFullAccessToEvents()) == true else { return failure("denied") }
            guard allowed(action, pid, payload) else { return failure("profile_changed") }
            return ["ok": true]
        }
        guard EKEventStore.authorizationStatus(for: .event) == .fullAccess else { return failure("denied") }
        store.reset()
        if action == "list" {
            let calendars = store.calendars(for: .event).compactMap { calendar -> [String: String]? in
                guard let key = token(calendar), let source = calendar.source else { return nil }
                return ["id": calendar.calendarIdentifier, "token": key, "name": "\(calendar.title) · \(source.title)"]
            }
            guard allowed(action, pid, payload) else { return failure("profile_changed") }
            return ["ok": true, "calendars": calendars]
        }
        guard let id = payload.id, let calendar = store.calendar(withIdentifier: id),
              let key = token(calendar), key == payload.token else { return failure("calendar_unavailable") }
        do {
            return try reconcile(action, pid, payload, calendar, key)
        } catch {
            store.reset()
            return failure("calendar_unavailable")
        }
    }

    // Only IDs created by this installation are eligible. A copied event (even one with
    // identical dates, title and URL) and events saved in the system editor stay independent.
    private struct Link: Codable, Equatable {
        let id: String
        let external: String?
        init(_ event: EKEvent) {
            id = event.calendarItemIdentifier
            external = event.calendarItemExternalIdentifier
        }
    }

    private func lookup(_ link: Link, in calendar: EKCalendar) -> EKEvent? {
        if let event = store.calendarItem(withIdentifier: link.id) as? EKEvent { return event }
        // A full provider resync can replace the local identifier.
        guard let external = link.external, !external.isEmpty else { return nil }
        let matches = store.calendarItems(withExternalIdentifier: external).filter { $0.calendar?.calendarIdentifier == calendar.calendarIdentifier }
        return matches.count == 1 ? matches.first as? EKEvent : nil
    }

    private func reconcile(_ action: String, _ pid: String, _ payload: Payload, _ calendar: EKCalendar, _ calendarKey: String) throws -> Object {
        var school = Calendar(identifier: .gregorian)
        school.timeZone = TimeZone(identifier: "Europe/Prague")!
        let schoolDay = Date.ISO8601FormatStyle(timeZone: school.timeZone).year().month().day()
        let localDay = Date.ISO8601FormatStyle(timeZone: .current).year().month().day()
        let now = Date(), today = schoolDay.format(now)
        let weekday = (school.component(.weekday, from: now) + 5) % 7
        let until = schoolDay.format(school.date(byAdding: .day, value: 13 - weekday, to: now)!)
        let removing = action == "remove"
        let sources = removing ? "LTHP" : payload.sources ?? ""
        let days = Set(payload.days ?? [])
        var wanted: [String: Entry] = [:]
        if !removing {
            guard payload.today == today else { return failure("stale") }
            guard let events = payload.events, payload.days != nil else { return failure("invalid_input") }
            var utc = Calendar(identifier: .gregorian)
            utc.timeZone = .gmt
            let local = Calendar(identifier: .gregorian)
            for item in events {
                guard item.source.utf8.count == 1, sources.contains(item.source), !item.key.isEmpty, !item.title.isEmpty,
                      item.start >= 0, item.end > item.start, item.end < 253402300800000,
                      item.end - item.start <= 86400000 else { return failure("invalid_input") }
                var start = Date(timeIntervalSince1970: Double(item.start) / 1000)
                var end = Date(timeIntervalSince1970: Double(item.end) / 1000)
                let allDay = "HP".contains(item.source)
                if allDay {
                    // JS encodes floating dates as UTC midnight, not an instant in the phone's zone.
                    guard item.start % 86400000 == 0, item.end - item.start == 86400000,
                          let midnight = local.date(from: utc.dateComponents([.year, .month, .day], from: start)),
                          let next = local.date(byAdding: .day, value: 1, to: midnight) else { return failure("invalid_input") }
                    start = midnight
                    end = next
                }
                let day = (allDay ? localDay : schoolDay).format(start)
                guard day >= today, day <= until, allDay || days.contains(day) else { return failure("invalid_input") }
                wanted[item.source + hash(item.key)] = Entry(item: item, start: start, end: end, allDay: allDay)
            }
        }

        let file = Core.directory.appendingPathComponent("calendar-\(hash(pid + ":" + calendarKey)).json")
        var links: [String: Link]
        do { links = try JSONDecoder().decode([String: Link].self, from: Data(contentsOf: file)) }
        catch CocoaError.fileReadNoSuchFile { links = [:] }
        var kept: [String: Link] = [:]
        var changed = 0, removed = 0
        func save(_ entry: Entry, to event: EKEvent) throws {
            let zone = entry.allDay ? nil : school.timeZone
            if event.title == entry.item.title, (event.location ?? "") == entry.item.location,
               event.startDate == entry.start, event.endDate == entry.end, event.isAllDay == entry.allDay,
               entry.allDay || event.timeZone == zone { return }
            event.title = entry.item.title
            event.location = entry.item.location
            event.isAllDay = entry.allDay
            event.timeZone = zone
            event.startDate = entry.start
            event.endDate = entry.end
            try store.save(event, span: .thisEvent, commit: false)
            changed += 1
        }
        for (key, link) in links {
            guard let source = key.first, let event = lookup(link, in: calendar),
                  event.calendar?.calendarIdentifier == calendar.calendarIdentifier, let start = event.startDate,
                  !event.hasRecurrenceRules, !event.isDetached, !event.hasAttendees else { continue }
            let day = (event.isAllDay ? localDay : schoolDay).format(start)
            if day < today { continue }
            if !sources.contains(source) || (!removing && day > until) {
                wanted.removeValue(forKey: key)
            } else if let entry = wanted.removeValue(forKey: key) {
                try save(entry, to: event)
            } else if removing || !"LT".contains(source) || days.contains(day) {
                try store.remove(event, span: .thisEvent, commit: false)
                removed += 1
                continue
            }
            kept[key] = Link(event)
        }
        var inserted: [String: EKEvent] = [:]
        for (key, entry) in wanted {
            let event = EKEvent(eventStore: store)
            event.calendar = calendar
            try save(entry, to: event)
            inserted[key] = event
            links[key] = Link(event)
        }
        func persist(_ index: [String: Link]) throws {
            try JSONEncoder().encode(index).write(to: file, options: [.atomic, .completeFileProtection])
        }
        guard allowed(action, pid, payload), today == schoolDay.format(Date()) else { return failure("stale") }
        guard let target = store.calendar(withIdentifier: calendar.calendarIdentifier),
              token(target) == calendarKey else { return failure("calendar_unavailable") }
        if changed + removed > 0 {
            // Record insertions before commit, but keep old links until deletion succeeds.
            if !inserted.isEmpty { try persist(links) }
            try store.commit()
            for (key, event) in inserted { kept[key] = Link(event) }
        }
        if kept != links { try persist(kept) }
        return ["ok": true, "changed": changed, "removed": removed]
    }
}
