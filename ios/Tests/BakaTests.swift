#if targetEnvironment(simulator)
import WebKit
import XCTest
@testable import Baka

final class BakaTests: XCTestCase {
    @MainActor func testStudentSession() async throws {
        continueAfterFailure = false
        let app = BakaApp.shared
        let start = ContinuousClock.now
        while app.controller?.web == nil && start.duration(to: .now) < .seconds(15) {
            try await Task.sleep(for: .milliseconds(100))
        }
        XCTAssertTrue(app.ready, "Keychain or native initialization failed")
        let controller = try XCTUnwrap(app.controller)
        let web = try XCTUnwrap(controller.web)
        XCTAssertTrue(Core.testing)
        XCTAssertFalse(controller.trusted(URL(string: "https://example.org/index.html")))
        XCTAssertFalse(controller.trusted(Core.directory.appending(path: "accounts.json")))

        func check(_ code: String) async throws {
            let result: Any = try await withCheckedThrowingContinuation { reply in
                web.callAsyncJavaScript(code, arguments: [:], in: nil, in: .page) {
                    reply.resume(with: $0)
                }
            }
            XCTAssertEqual(result as? Bool, true, "\(result): \(code)")
        }
        func visible(_ condition: String, _ screen: String) async throws {
            let deadline = ContinuousClock.now.advanced(by: .seconds(12))
            while ContinuousClock.now < deadline {
                if (try? await web.evaluateJavaScript("!!(\(condition))")) as? Bool == true { break }
                try await Task.sleep(for: .milliseconds(100))
            }
            try await Task.sleep(for: .milliseconds(450))
            let image = try await web.takeSnapshot(configuration: nil)
            let attachment = XCTAttachment(data: try XCTUnwrap(image.pngData()), uniformTypeIdentifier: "public.png")
            attachment.name = screen + ".png"
            attachment.lifetime = .keepAlways
            add(attachment)
            try await check("return !!(\(condition)) && document.documentElement.scrollWidth <= window.innerWidth + 1")
        }

        try await visible("document.querySelector('.ready .ob-foot button')", "choose-layout")
        try await check("""
            const device = await BK.native.appInfo(), bounds = await BK.native.insets();
            if (!BK.ios || window.Android || !device.sdk || bounds.bottom <= 0 || !window.crypto?.subtle)
              return {ios: BK.ios, sdk: device.sdk, bounds, webCrypto: !!window.crypto?.subtle};
            if ((await BK.native.setSetting('mod.appLock', 'false')).ok ||
                (await BK.native.setSetting('mod.safeMode', 'true')).ok ||
                (await BK.native.call('upload', '/api/3/komens/attachment', '/etc/hosts')).ok ||
                await BK.native.shareUri('file:///etc/hosts', '') || await BK.native.openWeb('javascript:alert(1)', '')) return false;
            document.querySelector('.ob-opt[data-id="apple"] input').click();
            document.querySelector('.ob-foot button').click();
            return true;
            """)
        try await visible("!document.querySelector('.ob') && document.querySelector('.lg-search input')", "login")
        try await check("""
            const town = document.querySelector('.lg-search input');
            town.value = 'pra';
            town.dispatchEvent(new Event('input', {bubbles:true}));
            return typeof await BK.native.call('backgroundRefresh') === 'boolean';
            """)
        try await visible("document.querySelector('.lg-list button')?.textContent.includes('Praha')", "town")
        try await check("document.querySelector('.lg-list button').click(); return true")
        try await visible("document.querySelector('.lg-school-row')?.textContent.includes('school.invalid')", "school")
        try await check("document.querySelector('.lg-school-row').click(); return true")
        try await visible("!document.querySelector('.lg-sheet') && document.querySelector('.lg-picked-url')?.textContent.includes('school.invalid')", "selected-school")
        try await check("""
            const submit = document.querySelector('.lg-card > button.primary');
            submit.click();
            return document.querySelectorAll('.lg-fields [aria-invalid=true]').length === 2 &&
                   !(await BK.native.activeProfile());
            """)
        try await check("""
            const [user, password] = document.querySelectorAll('.lg-fields input');
            user.value = 'test';
            password.value = 'simulator-password';
            for (const field of [user, password]) field.dispatchEvent(new Event('input', {bubbles:true}));
            document.querySelector('.lg-card > button.primary').click();
            return true;
            """)
        try await visible("BK.user.data && !document.documentElement.classList.contains('typing') && document.querySelector('#dock')?.offsetHeight > 0", "today")
        XCTAssertEqual(web.bounds.height, controller.view.bounds.height, accuracy: 1)
        try await check("""
            const session = await BK.native.activeProfile();
            const marks = await BK.api.get('/api/3/marks');
            const cache = await BK.api.peek('GET', '/api/3/marks');
            const wrong = await BK.native.peek('GET', '/api/3/marks', '', 'another-profile');
            return session.id === BK.profile.id && session.name === 'Alex' && !session.oneTime && !wrong &&
              marks.data.Subjects[0].AverageText === '1,75' && cache.data.Subjects[0].Marks[0].Caption === 'Lineární rovnice';
            """)
        let accounts = try String(contentsOf: Core.directory.appending(path: "accounts.json"), encoding: .utf8)
        XCTAssertFalse(accounts.contains("simulator-password"))
        XCTAssertFalse(accounts.contains("fixture-refresh-"))
        let timetable = try XCTUnwrap(UIApplication.shared.shortcutItems?.first { $0.type == "#/rozvrh" })
        XCTAssertFalse(app.openShortcut(UIApplicationShortcutItem(type: "#/login", localizedTitle: "Login")))
        try await check("document.querySelector('#dock a[href=\"#/rozvrh\"]').click(); return true")
        try await visible("BK.router.current()?.path === 'rozvrh' && document.querySelector('#view .tt-grid')", "week")
        try await check("document.querySelector('#dock a[href=\"#/znamky\"]').click(); return true")
        try await visible("BK.router.current()?.path === 'znamky' && document.querySelector('#view').textContent.includes('Matematika')", "marks")
        try await check("document.querySelector('#dock a[href=\"#/komens\"]').click(); return true")
        try await visible("BK.router.current()?.path === 'komens' && document.querySelector('#view').textContent.includes('Inbox')", "komens")
        try await check("BK.go('#/vzhled'); return true")
        try await visible("document.querySelectorAll('.vz-icons img').length === 9 && !document.querySelector('.vz-custom-icon')", "appearance")
        try await check("return Array.from(document.querySelectorAll('.vz-icons img')).every(i => i.naturalWidth > 0)")
        controller.overrideUserInterfaceStyle = .dark
        controller.traitOverrides.preferredContentSizeCategory = .extraExtraLarge
        try await visible("document.documentElement.dataset.theme === 'baka-dark' && parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fs')) > 1", "large-dark")
        XCTAssertTrue(controller.accessibilityPerformEscape())
        try await visible("BK.router.current()?.path === 'komens'", "back")
        try await check("BK.go('#/mods'); return true")
        try await visible("document.querySelector('.mods-tools input[type=search]')", "mods")
        try await check("""
            const search = document.querySelector('.mods-tools input[type=search]');
            search.focus();
            await new Promise(resolve => requestAnimationFrame(resolve));
            search.blur();
            await new Promise(resolve => requestAnimationFrame(resolve));
            return !((await BK.native.insets()).keyboard) && !document.documentElement.classList.contains('typing');
            """)
        let harness = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "navigation", withExtension: "js"))
        let navigation = try String(contentsOf: harness, encoding: .utf8)
        try await check("const result = await \(navigation); return result.ok;")
        try await check("BK.go('#/nastaveni/notifikace'); return true")
        try await visible("BK.router.current()?.path === 'nastaveni/notifikace' && document.querySelector('#view .row')", "notifications")
        try await check("""
            const key = 'pluginData.lessonNotes.' + BK.profile.id;
            return (await BK.native.setSetting(key, JSON.stringify({lesson:'saved-on-device'}))).ok;
            """)
        controller.cover()
        controller.background()
        XCTAssertTrue(web.accessibilityElementsHidden)
        XCTAssertFalse(controller.accessibilityPerformEscape())
        controller.webViewWebContentProcessDidTerminate(web)
        XCTAssertTrue(app.openShortcut(timetable))
        XCTAssertEqual(app.pendingRoute, "#/rozvrh")
        XCTAssertTrue(Core.start())
        controller.activate()
        try await visible("document.querySelector('.ready .tt-grid') && BK.user.data && BK.profile?.name === 'Alex'", "restored-week")
        XCTAssertTrue(app.pendingRoute.isEmpty)
        XCTAssertFalse(web.accessibilityElementsHidden)
        try await check("""
            if (BK.setting('pluginData.lessonNotes')?.lesson !== 'saved-on-device') return false;
            const original = BK.profile.id;
            const guest = await BK.native.login('https://school.invalid', 'guest', 'temporary', '', true);
            if (!guest.ok || !guest.profile.oneTime || (await BK.native.setSetting('language', '"cs"')).ok) return false;
            if (!(await BK.native.switchProfile(original))) return false;
            if ((await BK.native.profiles()).some(p => p.oneTime)) return false;
            return await BK.native.removeProfile(original) && !(await BK.native.activeProfile());
            """)
        XCTAssertTrue(UIApplication.shared.shortcutItems?.isEmpty ?? true)
        XCTAssertTrue(Core.start())
        XCTAssertTrue(Core.run(["cmd": "activeProfile"]) is NSNull)
    }
}
#endif
