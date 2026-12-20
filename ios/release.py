"""Prepare GitHub release assets from baka.ipa and screenshots/ in the same CI run."""

from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import plistlib
import shutil
import sys
from zipfile import ZipFile


ios = Path(__file__).resolve().parent
folder = Path(sys.argv[1])
ipa = folder / 'baka.ipa'
app = 'Payload/Baka.app/'
with ZipFile(ipa) as archive:
    info = plistlib.loads(archive.read(app + 'Info.plist'))
    if info['CFBundleIdentifier'] != 'sh.tesy.baka' or info['CFBundleSupportedPlatforms'] != ['iPhoneOS'] or info['UIDeviceFamily'] != [1]:
        sys.exit('Expected the Baka iPhone device build')
    if len(info['CFBundleIcons']['CFBundleAlternateIcons']) != 8:
        sys.exit('Missing alternative icons')
    for name in archive.namelist():
        if any(part in name for part in ('/fixtures/', '.xctest', '/navigation.js', '.mobileprovision', '/_CodeSignature/')):
            sys.exit(f'Unexpected file in unsigned release: {name}')
    for name in (info['CFBundleExecutable'], 'assets/index.html', 'PrivacyInfo.xcprivacy'):
        archive.getinfo(app + name)

version = info['CFBundleShortVersionString']
build = info['CFBundleVersion']
repo = 'https://github.com/ItsTesy/baka'
base = f'{repo}/releases/download/ios-{version}/'
source = ios.parent / 'altstore.json'
previous = json.loads(source.read_text())['apps'][0]['versions'] if source.exists() else []
current = {
    'version': version,
    'buildVersion': build,
    'date': datetime.now(timezone.utc).date().isoformat(),
    'downloadURL': base + ipa.name,
    'size': ipa.stat().st_size,
    'minOSVersion': info['MinimumOSVersion'],
}

screens = folder / 'screenshots'
manifest = json.loads((screens / 'manifest.json').read_text())
shots = {attachment['suggestedHumanReadableName'].split('_')[0]: attachment['exportedFileName']
         for test in manifest for attachment in test['attachments'] if not attachment['isAssociatedWithFailure']}
previews = ['today', 'week', 'marks']
for screen in previews:
    shutil.copyfile(screens / Path(shots[screen]).name, folder / f'{screen}.png')
shutil.copyfile(ios / 'Generated/Icons.xcassets/anime.appiconset/icon.png', folder / 'icon.png')

listing = {
    'name': info['CFBundleDisplayName'],
    'bundleIdentifier': info['CFBundleIdentifier'],
    'developerName': 'tesy',
    'localizedDescription': 'An unofficial Bakaláři app for students and parents. Check your timetable, marks, homework and Komens messages. Requires a school account.',
    'iconURL': base + 'icon.png',
    'tintColor': '#0078BF',
    'screenshots': [base + name + '.png' for name in previews],
    'versions': [current] + [v for v in previous if v['version'] != version],
    'appPermissions': {
        'entitlements': [],
        'privacy': {k: v for k, v in info.items() if k.endswith('UsageDescription')},
    },
}
feed = {'name': 'Baka', 'website': repo + '/tree/ios', 'apps': [listing], 'news': []}
(folder / 'altstore.json').write_text(json.dumps(feed, indent=2, ensure_ascii=False) + '\n')
digest = hashlib.sha256()
with ipa.open('rb') as binary:
    for chunk in iter(lambda: binary.read(1 << 20), b''):
        digest.update(chunk)
(folder / 'baka.ipa.sha256').write_text(f'{digest.hexdigest()}  {ipa.name}\n')
print(f'Baka {version} ({build}), iOS {info["MinimumOSVersion"]}+, {digest.hexdigest()}')
