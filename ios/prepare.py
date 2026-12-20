from base64 import b64decode
from io import BytesIO
import json
from pathlib import Path
import platform
import subprocess
from xml.etree import ElementTree as ET

from PIL import Image


ios = Path(__file__).resolve().parent
root = ios.parent
out = ios / 'Generated'
catalog = out / 'Icons.xcassets'
catalog.mkdir(parents=True, exist_ok=True)
info = {'author': 'xcode', 'version': 1}
(catalog / 'Contents.json').write_text(json.dumps({'info': info}))

# compose the same 72/108 crop as the previews, without a launcher mask
for svg in sorted((root / 'assets/icons').glob('app-*.svg')):
    name = svg.stem.removeprefix('app-')
    icon = catalog / f'{name}.appiconset'
    icon.mkdir(exist_ok=True)
    art = Image.new('RGB', (1024, 1024))
    for layer in ET.parse(svg).iter():
        if layer.tag.endswith('}rect') and layer.get('fill'):
            art = Image.new('RGB', art.size, layer.get('fill'))
        if layer.tag.endswith('}image'):
            data = b64decode(layer.attrib['href'].split(',', 1)[1], validate=True)
            with Image.open(BytesIO(data)) as png:
                edge = png.width // 6
                crop = png.convert('RGBA').crop((edge, edge, png.width - edge, png.height - edge))
                image = crop.resize(art.size, Image.Resampling.LANCZOS)
                art.paste(image, mask=image.getchannel('A'))
    art.save(icon / 'icon.png')
    spec = {'filename': 'icon.png', 'idiom': 'universal', 'platform': 'ios', 'size': '1024x1024'}
    (icon / 'Contents.json').write_text(json.dumps({'info': info, 'images': [spec]}))

fixtures = out / 'fixtures'
fixtures.mkdir(exist_ok=True)
subprocess.run(['node', root / 'dev/demo.mjs', 'student', fixtures], check=True)
entries = json.loads((fixtures / '_manifest.json').read_text())['entries']
responses = {f"{v['method']} {v['url']}": {'file': f'{k}.json'} for k, v in entries.items()}
directory = 'GET /api/v1/municipality'
responses[directory] = {'body': json.dumps([{'name': 'Praha', 'schoolCount': 1}])}
responses[directory + '/Praha'] = {'body': json.dumps({'schools': [
    {'id': 'demo', 'name': 'Ukázková škola', 'schoolUrl': 'https://school.invalid'}
]})}
(fixtures / 'map.json').write_text(json.dumps(responses))
if platform.system() == 'Darwin':
    simulator = 'aarch64-apple-ios-sim' if platform.machine() == 'arm64' else 'x86_64-apple-ios'
    subprocess.run(['rustup', 'target', 'add', 'aarch64-apple-ios', simulator], check=True)
    subprocess.run(['xcodegen', 'generate'], cwd=ios, check=True)
