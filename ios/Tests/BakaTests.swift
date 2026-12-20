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
        let map = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "map", withExtension: "json", subdirectory: "fixtures"))
        XCTAssertTrue(Core.simulate(using: map))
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
        try await visible("!document.querySelector('.ob') && document.querySelector('.lg-card input[type=password]')", "login")
        try await check("""
            const login = await BK.native.login('https://school.invalid', 'test', 'simulator-password', 'Demo', false);
            if (!login.ok || login.profile.name !== 'Alex') return login.error || 'unexpected profile';
            await BK.afterLogin(login.profile);
            const session = await BK.native.activeProfile();
            const marks = await BK.api.get('/api/3/marks');
            const cache = await BK.api.peek('GET', '/api/3/marks');
            const wrong = await BK.native.peek('GET', '/api/3/marks', '', 'another-profile');
            return session.id === login.profile.id && !session.oneTime && !wrong &&
              marks.data.Subjects[0].AverageText === '1,75' && cache.data.Subjects[0].Marks[0].Caption === 'Lineární rovnice';
            """)
        let accounts = try String(contentsOf: Core.directory.appending(path: "accounts.json"), encoding: .utf8)
        XCTAssertFalse(accounts.contains("simulator-password"))
        XCTAssertFalse(accounts.contains("fixture-refresh-"))
        try await visible("BK.user.data && document.querySelector('#dock:not([hidden])')", "today")
        try await check("document.querySelector('#dock a[href=\"#/rozvrh\"]').click(); return true")
        try await visible("BK.router.current()?.path === 'rozvrh' && document.querySelector('#view .tt-grid')", "week")
        try await check("document.querySelector('#dock a[href=\"#/znamky\"]').click(); return true")
        try await visible("BK.router.current()?.path === 'znamky' && document.querySelector('#view').textContent.includes('Matematika')", "marks")
        try await check("document.querySelector('#dock a[href=\"#/komens\"]').click(); return true")
        try await visible("BK.router.current()?.path === 'komens' && document.querySelector('#view').textContent.includes('Inbox')", "komens")
        try await check("BK.go('#/vzhled'); return true")
        try await visible("document.querySelectorAll('.vz-icons img').length === 9 && !document.querySelector('.vz-custom-icon')", "appearance")
        try await check("""
            if (!Array.from(document.querySelectorAll('.vz-icons img')).every(i => i.naturalWidth > 0)) return false;
            const original = BK.profile.id;
            const guest = await BK.native.login('https://school.invalid', 'guest', 'temporary', '', true);
            if (!guest.ok || !guest.profile.oneTime || (await BK.native.setSetting('language', '"cs"')).ok) return false;
            if (!(await BK.native.switchProfile(original))) return false;
            if ((await BK.native.profiles()).some(p => p.oneTime)) return false;
            return await BK.native.removeProfile(original) && !(await BK.native.activeProfile());
            """)
    }
}
#endif
