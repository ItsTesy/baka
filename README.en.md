<p align="right"><a href="README.md">Česky</a> · <strong>English</strong></p>

<p align="center">
  <img src=".github/readme/baka.webp" width="365" alt="baka: Natsuki next to Bakaláři with the last four letters crossed out">
</p>

<p align="center">
  <a href="#android"><img src=".github/readme/android.png" width="96" alt="Android 13+"></a>
  <a href="https://github.com/ItsTesy/baka/releases/tag/v0.46"><img src=".github/readme/release.png" width="54" alt="Android v0.46"></a>
  <a href="https://github.com/ItsTesy/baka/releases/download/v0.46/baka.apk"><img src=".github/readme/apk.png" width="66" alt="Download APK, 4.4 MB"></a><br>
  <a href="#iphone"><img src=".github/readme/ios.png" width="84" alt="iOS 17+"></a>
  <a href="https://github.com/ItsTesy/baka/releases/tag/ios-0.46.1"><img src=".github/readme/ios-release.png" width="66" alt="iOS v0.46.1"></a>
  <a href="https://github.com/ItsTesy/baka/releases/download/ios-0.46.1/baka.ipa"><img src=".github/readme/ipa.png" width="66" alt="Download IPA, 6.5 MB"></a>
</p>

<p align="center">
  <a href="https://github.com/ItsTesy/baka/releases/download/v0.46/baka.apk"><strong>Download APK</strong></a> ·
  <a href="#iphone"><strong>Install on iPhone</strong></a> ·
  <a href="themes/">Themes</a> ·
  <a href="#mods">48 mods</a>
</p>

**baka** is an unofficial Bakaláři app for Android and iPhone. You can sign in with your school account and keep the official app installed.

You can add private notes to lessons in your timetable or see how your next test could change your average. Each mod has its own switch.

<p align="center">
  <img src=".github/readme/rozvrh.webp" width="30%" alt="Colour-coded week with a note on Monday’s maths lesson">
  <img src=".github/readme/znamky.webp" width="30%" alt="Four maths marks and their weighted average in Minimal Blue">
  <img src=".github/readme/upravy.webp" width="30%" alt="Mod switches in Material Teal"><br>
  <sub>Android: timetable, marks and mod settings on a demo account.</sub>
</p>

<details>
<summary>What does Baka look like on iPhone?</summary>

<p align="center">
  <img src=".github/readme/iphone-today.webp" width="30%" alt="Monday’s lessons starting with maths in room 105">
  <img src=".github/readme/iphone-week.webp" width="30%" alt="Weekly timetable with room numbers and a change on Wednesday">
  <img src=".github/readme/iphone-marks.webp" width="30%" alt="Subject averages and a new 2 in maths"><br>
  <sub>iPhone: today’s lessons, the full week and marks on a demo account.</sub>
</p>

</details>

<details>
<summary>Screen recordings: switching tabs, changing themes and trying a mark</summary>

<p align="center">
  <img src=".github/readme/listovani.webp" width="30%" alt="Switching from Week to Marks, opening maths and going back">
  <img src=".github/readme/prepinani.webp" width="30%" alt="Switching from Apple to dark Material Pink and back">
  <img src=".github/readme/co-kdyby.webp" width="30%" alt="Trying a 3, a 2 and a 1 on a test worth four units">
</p>

The [grade calculator](.github/readme/vypocet.webp) on the right starts with a maths average of 1.75. A 1 (the best Czech mark) on a test with a weight of 4 brings it to 1.50: `(14 + 4) ÷ (8 + 4) = 1.50`. The estimate stays on your phone.

</details>

## Install

### Android

1. Download [baka.apk](https://github.com/ItsTesy/baka/releases/download/v0.46/baka.apk) on a phone running **Android 13 or later (arm64)**.
2. Open the file and confirm the installation. If you allow your browser to install apps, turn that permission back off afterwards.
3. Find your school in Baka or enter its Bakaláři address. **Check the address before entering your school password.**

To update, open the new APK. If Android reports a signature mismatch, don’t uninstall the old version. You’d lose your local data.

[What’s new in 0.46](CHANGELOG.md) · [Report a bug](https://github.com/ItsTesy/baka/issues/new?template=bug.yml) · [Suggest a feature](https://github.com/ItsTesy/baka/issues/new?template=feature.yml)

### iPhone

**iOS 17 or later** · [Baka 0.46.1](https://github.com/ItsTesy/baka/releases/tag/ios-0.46.1) · [Download IPA](https://github.com/ItsTesy/baka/releases/download/ios-0.46.1/baka.ipa) · [SHA-256](https://github.com/ItsTesy/baka/releases/download/ios-0.46.1/baka.ipa.sha256)

Baka isn’t on the App Store. **AltStore Classic** (not PAL) downloads the unsigned IPA and signs it with your Apple account. A free account works. You don’t need to download the IPA yourself.

1. Set up AltStore Classic from a [Mac](https://faq.altstore.io/altstore-classic/how-to-install-altstore-macos) or [Windows PC](https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows) with your Apple account. Follow the prompts to trust your developer profile and enable Developer Mode on the iPhone.
2. In AltStore, open **Browse → Sources → +** and paste this address:

   `https://raw.githubusercontent.com/ItsTesy/baka/main/altstore.json`

3. Add the source and install Baka. Check the school address before entering your school password. Only enter it in Baka, never in the signing tool.

With a free Apple account, refresh the signature in **My Apps** at least every seven days while AltServer is running on the same network. Update in place with the same account and app ID. Deleting Baka removes local notes and drafts.

Version 0.46.1 passed [iPhone simulator tests](https://github.com/ItsTesy/baka/actions/runs/50659006575) with a demo account. It hasn’t been tested on a physical iPhone or with a real school account yet.

Long-press the icon for shortcuts to modules your account can access. iOS schedules background checks, so alerts can be late. AppLock hides notification details but can’t block screenshots. You can switch between nine icons. Widgets and custom image shortcuts inside Baka are Android-only.

<details>
<summary>Build from source on a Mac</summary>

Install Xcode with an iOS Simulator, Rust via rustup, XcodeGen, Node.js and Python 3 with Pillow. Run these commands from the repo root:

```sh
python3 ios/prepare.py
open ios/Baka.xcodeproj
```

Choose the Baka scheme and an iPhone simulator. Run with ⌘R or test with ⌘U. For your own iPhone, select your team and a unique bundle ID under **Signing & Capabilities** first. Run the preparation command again after changing the icons, version, demo data or project structure.

</details>

## Mods

<img align="right" src=".github/readme/jedna.webp" width="86" alt="Natsuki with a 1">

Open **Settings → Baka Mods** and switch on the ones you want. Tap a mod’s name to change its settings.

<details>
<summary><b>Marks and attendance</b> · 13</summary>

- **Grade spoilers**: tap a new mark when you’re ready to see it. Your average and notifications won’t give it away.
- **Homework logger**: did the deadline move? Refresh your homework to see what changed, including assignments that disappeared or came back.
- **Grade calculator**: try another mark, a points total or a different rounding rule. Your estimates stay on your phone.
- **Mark history**: after the first refresh, track new, edited and deleted marks on this device.
- **Weights and impact**: see which test moved your average and by how much.
- **Average over time**: follow the weighted average by day this term, on a chart or in a list.
- **Target average**: set a different goal for each subject.
- **Grade colours**: give marks from 1 to 5 distinct colours.
- **Weighted average**: calculate it from the raw marks and weights alongside the school’s number.
- **Absence calculator**: check how many lessons are left before the limit and try one more absence. You supply any rule linking attendance to grades.
- **School records**: keep marks, reports, attendance and messages across terms. Optionally log your own activity on this device.
- **Teacher statistics**: start with your account’s grades. Add anonymous summaries to compare classes.
- **Assessment planner**: sort homework and tests by deadline or impact on your average.

</details>

<details>
<summary><b>Timetable</b> · 11</summary>

- **Next by subject**: open a maths lesson and tap **Upcoming lessons** to see when you have maths again this week and next.
- **Catch-up**: pick the days you missed to see the lesson topics, homework and tests your school recorded.
- **Clean share**: save or share this week’s or next week’s timetable as a PNG. Only dates, times and subjects make it into the picture.
- **Lesson countdown**: minutes until the bell.
- **Compact timetable**: fit more lessons into the day and week views.
- **Room first**: put the room number before the subject.
- **Today's teaching time**: see how much of today is over, excluding breaks and cancelled lessons.
- **Tomorrow's briefing**: tomorrow’s lessons, changes, unfinished work and an optional evening reminder.
- **Possibly unused rooms**: find rooms that might be free during a particular lesson.
- **Lesson notes**: leave a private note on one particular lesson.
- **Timetable changes**: compare the last two distinct timetables for each of up to 28 tracked days.

</details>

<details>
<summary><b>Komens messages</b> · 8</summary>

- **Undo send**: give yourself 5, 10, 20 or 30 seconds to change your mind. Leaving the editor during the countdown cancels the send. You can’t recall a delivered message.
- **Message templates**: save replies you use often. When you insert one, `{name}` becomes your name and `{date}` becomes today’s date.
- **Message history**: keep up to three text versions of the latest 50 received messages. Long texts get cut short.
- **Pinned messages**: keep selected messages at the top of your inbox.
- **Message filters**: search loaded messages by teacher, subject line, date or attachment.
- **Message folders**: sort locally by hand or with rules.
- **Muted senders**: silence notifications without losing the messages.
- **Absence note writer**: write for yourself or your child. Pick a language, dates, lessons and reason. Your school decides whether you can send it.

</details>

<details>
<summary><b>Home and appearance</b> · 7</summary>

- **Teacher aliases**: pick names, colours and photos for your teachers. Only you see them. They don’t change who gets a Komens message.
- **Custom dashboard**: hide or reorder modules. They’re still in the menu.
- **Navigation shortcuts**: pick up to three school modules for the bottom bar.
- **Custom CSS**: preview changes as you type or go back to the saved version.
- **Theme gallery**: preview a shared `BAKATHEME1` code before applying it and save your favourites.
- **Wallpaper**: pick your own background, opacity and blur.
- **Custom fonts**: import fonts from your phone.

</details>

<details>
<summary><b>Tools and privacy</b> · 9</summary>

- **Double tap actions**: double tap a message to reply or pin it. Choose separate shortcuts for lessons and marks.
- **Notification rules**: pick a sound and vibration pattern by mark, subject or teacher. Baka checks the rules from top to bottom.
- **Export to calendar**: choose a calendar on your phone for lessons, tests and homework. Sync it manually or let Baka update it when it refreshes your school data.
- **Search Baka**: find cached messages, marks, lessons, homework and events offline.
- **Custom gestures**: assign actions to swipes or a long press on the top bar.
- **Custom notifications**: edit the wording and pick the subjects you care about.
- **Offline attachments**: save individual files or fetch them automatically from selected Komens and homework folders.
- **Screenshot mode**: hide account details and Komens previews. Open messages and forms are still visible.
- **AppLock**: require device authentication on return. On iPhone, it hides notification details. On Android, it blocks screenshots but leaves notifications and widgets visible.

</details>

## Appearance

You can switch to an older Bakaláři layout in **Settings → Appearance → Interface style**. The [theme gallery](themes/) shows every variant and includes three downloadable themes: [Dark Pink](themes/dark-pink.txt), [Cream](themes/cream.txt) and [OLED Mint](themes/oled-mint.txt).

<details>
<summary>Compare all six styles</summary>

<p align="center">
  <img src="themes/previews/baka-light.webp" width="30%" alt="Apple light">
  <img src="themes/previews/material-rose-dark.webp" width="30%" alt="Material Pink dark">
  <img src="themes/previews/daybook-light.webp" width="30%" alt="Minimal light"><br>
  Apple · Material Pink · Minimal
</p>
<p align="center">
  <img src="themes/previews/steel-dark.webp" width="30%" alt="Minimal Blue dark">
  <img src="themes/previews/original-light.webp" width="30%" alt="Baka light">
  <img src="themes/previews/bakalari-2020-dark.webp" width="30%" alt="Bakaláři OnLine 2020 dark"><br>
  Minimal Blue · Baka · Bakaláři 2020
</p>

[Share a theme](https://github.com/ItsTesy/baka/issues/new?template=theme.yml)

</details>

Add, hide or restore themes in **Settings → Appearance → Interface style**. You can also rename, edit or delete your own themes there.

Choose from [nine icons](.github/readme/ikony.webp) in **Settings → Appearance → App icon**. Both Natsuki and chibi come in blue and rose. On Android you can also use your own image for a home screen shortcut. The app drawer keeps the built-in icon you picked.

## FAQ

<details>
<summary>What stays on my phone? What does Baka send?</summary>

| When you… | On your device | What leaves it |
| --- | --- | --- |
| Find a school and sign in | Saved passwords and refresh tokens are encrypted. [Android Keystore](src/sh/tesy/baka/Vault.java) or [iOS Keychain](ios/Baka/Core.swift) protects the key. | The Bakaláři directory gets a town lookup. Your selected school server gets your username and password over HTTPS. |
| Read your timetable, marks and messages | Cached data, lesson notes and local history. | Baka syncs with school, including in the background. Opening a message may mark it as read on the server. |
| Try a hypothetical mark | **Grade calculator** keeps your estimates local. | The separate school **Predictor** in Marks [sends the subject, trial marks, weights and point limits](assets/js/views/marks.js) to `/marks/what-if`. It doesn’t record a real grade. |
| Write in Komens | Templates stay on your phone. The countdown delays only the final send. | Attachments can upload and ordinary drafts can autosave to school while you type. Baka asks before saving an absence note to the server. |
| Share your timetable | Baka creates the image locally. The preview shows exactly what you’ll share. | Only the app you choose in the share sheet gets the image. |
| Connect a calendar | Baka asks for read and write access when you choose a calendar. | A synced calendar can send events to its provider. People with access to a shared calendar may also see them. |
| Connect your own AI | Baka fills in the dates, lessons, reason and message on your device. | After you confirm, [the provider gets](core/tests/excuse_writer.rs) only the language and who you’re writing for from the form, plus the model name and API authentication. |
| Open a page inside Baka | Android or the iOS Safari view handles web cookies. | You connect directly to that site. It still sees normal web requests. |
| Export something | **School records JSON is unencrypted.** It includes message bodies without attachments. | You choose where to send it. Profile transfer uses a separate password and includes identifiers and school URLs, not school passwords or drafts. Theme codes can include custom CSS. |

Removing an account deletes its local notes and archive. **Mod safe mode** pauses AppLock too. If the lock is on, your phone asks you to authenticate first.

</details>

<details>
<summary>School accounts, signing in and iPhone support</summary>

**Can my school tell I’m using Baka?** The school server can log sign-ins and individual requests. Your school decides what it records and who has access. Baka doesn’t change your account permissions.

**Do I need my school password?** Yes, to access your own account. You can try the [demo](#demo) or read the [sign-in code](core/src) first. If your school doesn’t allow third-party clients, use the official app.

**Will it work at my school?** Your school needs an accessible Bakaláři API. Modules depend on the school and account type.

**Can I install the APK on an iPhone?** No, use the [iPhone build](#iphone) instead.

</details>

<details>
<summary>How does it compare with the official app?</summary>

| | [Bakaláři OnLine](https://play.google.com/store/apps/details?id=cz.bakalari.mobile&hl=cs) | baka |
| --- | --- | --- |
| Install | Google Play or App Store | Android APK or self-signed iPhone IPA |
| School day | Timetable, substitutions, marks, homework, attendance and Komens | Same basics, subject to school permissions |
| Offline | Previously loaded timetable and substitutions | Cached data, local search and selected attachments |
| Alerts | Push notifications from Bakaláři | Periodic checks scheduled by the phone. Alerts can arrive later. |
| Personal touches | For example, an account picture | 48 mods, six styles, CSS, gestures and nine icons |

The official column is based on the store listing. Both apps let you switch accounts. Baka’s timetable widget is only available on Android.

</details>

## Demo

Try a student, parent or teacher account with fictional data in your browser. On Linux with Bash, Node.js and Rust, run this from the repo root:

```sh
./dev/demo.sh
```

Open `http://127.0.0.1:8795/` to see the student account. To switch roles, stop the demo with `Ctrl+C` and run `./dev/demo.sh parent` or `./dev/demo.sh teacher`.

The first build downloads dependencies. After that, the demo reads local files and simulates writes. The teacher gradebook is read-only. You can’t try features that depend on Android or iOS in the browser. Don’t enter real account details.

[Write your own mod](docs/mods.md) · [Demo data](dev/demo.mjs) · [Test APKs](https://github.com/ItsTesy/baka/actions/workflows/test-apk.yml)

<details>
<summary>Tests, building an APK and why Actions builds won’t update your release</summary>

```sh
cargo test --locked --manifest-path core/Cargo.toml --features dev
node --test dev/*.test.js
```

[GitHub Actions](.github/workflows/test-apk.yml) runs tests and checks the icons on every push. The `baka-test-arm64.apk` artifact expires after seven days. Each run signs with a fresh disposable key. Use a clean test device rather than uninstalling the app you use every day.

For your own APK, add `zip`, a JDK, Rust via `rustup` and the Android SDK with `sdkmanager` on your `PATH`. The [build script](build.sh) looks for the SDK in `~/Android/sdk` and the JDK in `/usr/lib/jvm/default`. Set `ANDROID_HOME` and `JAVA_HOME` if yours are elsewhere.

```sh
sdkmanager "platforms;android-36" "build-tools;36.0.0" "ndk;29.0.14206865"
rustup target add aarch64-linux-android
cargo install cargo-ndk --locked
./build.sh
```

You’ll get `build/baka.apk`. The `VERSION` file sets the version code. Back up `release.keystore` and `keystore.pass` securely outside the repo. Updates need the same signature. Your own build uses a different key from the GitHub release.

</details>

## Why baka?

<img align="right" src=".github/readme/coze.webp" width="90" alt="Natsuki">

It’s the first four letters of **Baka**láři and the Japanese word ばか (“idiot”). The icon features Natsuki from *Doki Doki Literature Club!*

<details>
<summary>Credits and licences</summary>

<a href="LICENSE"><img src=".github/readme/mit.png" width="51" alt="Code: MIT"></a>

Baka is a student project with no affiliation to BAKALÁŘI software s.r.o. or Team Salvato. Code: [MIT](LICENSE). Source Sans 3 and Daybook Sans: [SIL OFL 1.1](assets/licenses/OFL.txt). [Tabler Icons](assets/licenses/tabler-icons-MIT.txt): MIT.

The Bakaláři logo and the [Natsuki](https://doki-doki-literature-club.fandom.com/wiki/Natsuki_(DDLC)) and [chibi Natsuki](https://ddlc.moe/images/sticker_n.png) art from *Doki Doki Literature Club!* (© Team Salvato, illustrated by Satchely) in the icons, stickers and [share image](.github/social-preview.png) aren’t covered by the MIT licence.

</details>
