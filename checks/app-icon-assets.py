from base64 import b64decode
from pathlib import Path
from xml.etree import ElementTree as ET

from PIL import Image

root = Path(__file__).resolve().parents[1]
resources = root / 'res/drawable-nodpi'

for variant in ('anime', 'chibi'):
    with Image.open(resources / f'ic_launcher_{variant}_fg.png') as image:
        alpha = image.convert('RGBA').getchannel('A')
        inset = image.width * 18 // 108
        visible = alpha.crop((inset, inset, image.width - inset, image.height - inset))
        bottom = visible.crop((0, visible.height - 1, visible.width, visible.height))
        assert bottom.getextrema()[1] >= 200, f'{variant}: visible gap below the character'
        assert visible.getextrema()[0] == 0, f'{variant}: opaque foreground hides the background'

for filename in ('ic_launcher_themed_fg.png', 'ic_launcher_chibi_themed_fg.png'):
    with Image.open(resources / filename) as image:
        assert image.getchannel('A').getextrema() == (0, 255), f'{filename}: themed icon lost its transparent silhouette'

android = '{http://schemas.android.com/apk/res/android}'
svg = '{http://www.w3.org/2000/svg}'
colors = {node.get('name'): node.text for node in ET.parse(root / 'res/values/colors.xml').findall('color')}
aliases = {node.get(android + 'name'): node for node in ET.parse(root / 'AndroidManifest.xml').findall('application/activity-alias')}

rose_layers = {'rose': ('chibi', 'chibi_themed'), 'rose-anime': ('anime', 'themed')}
for variant in ('night', 'paper', 'mint', *rose_layers):
    alias = aliases['.Launcher' + variant.title().replace('-', '')]
    icon = alias.get(android + 'icon').removeprefix('@mipmap/')
    adaptive = ET.parse(root / f'res/mipmap-anydpi-v26/{icon}.xml')
    preview = ET.parse(root / f'assets/icons/app-{variant}.svg').getroot()
    assert preview.get('viewBox') == '18 18 72 72', f'{variant}: incorrect launcher crop'
    background = adaptive.find('background').get(android + 'drawable').removeprefix('@color/')
    assert preview.find(svg + 'rect').get('fill').upper() == colors[background].upper(), f'{variant}: background mismatch'

    for layer in ('foreground', 'monochrome'):
        node = adaptive.find(layer)
        image = resources / (node.get(android + 'drawable').removeprefix('@drawable/') + '.png')
        if layer == 'foreground':
            art = preview.find(svg + 'image')
            assert b64decode(art.get('href').split(',', 1)[1], validate=True) == image.read_bytes(), f'{variant}: wrong artwork'
            for key, expected in zip(('x', 'y', 'width', 'height'), (0, 0, 108, 108)):
                assert float(art.get(key, '0')) == expected, f'{variant}: preview {key} mismatch'
        with Image.open(image) as bitmap:
            alpha = bitmap.convert('RGBA').getchannel('A')
            assert alpha.getextrema() == (0, 255), f'{variant}: missing {layer} silhouette'
            if variant in rose_layers:
                # the portraits run to the bottom edge just like their blue counterparts
                original = rose_layers[variant][0 if layer == 'foreground' else 1]
                with Image.open(resources / f'ic_launcher_{original}_fg.png') as source:
                    assert alpha.tobytes() == source.getchannel('A').tobytes(), f'{variant}: shifted {layer}'
                apex = alpha.getbbox()[1]
                left, _, right, _ = alpha.crop((0, apex, bitmap.width, apex + 1)).getbbox()
                assert abs(left + right - bitmap.width) <= 1, f'{variant}: off-center logo'
                edge = bitmap.height * 90 // 108
                bottom = alpha.crop((0, edge - 1, bitmap.width, edge))
                if layer == 'foreground':
                    assert bottom.getextrema()[1] >= 200, f'{variant}: floating portrait'
                else:
                    # Android tints a translucent silhouette that retains the skirt shading
                    assert bottom.getbbox(), f'{variant}: missing themed edge'
                continue
            # The central 66 dp circle is visible under every adaptive launcher mask.
            for y in range(bitmap.height):
                row = alpha.crop((0, y, bitmap.width, y + 1)).getbbox()
                if row:
                    dy = (y + .5) * 108 / bitmap.height - 54
                    dx = max(abs(x * 108 / bitmap.width - 54) for x in (row[0], row[2]))
                    assert dx * dx + dy * dy <= 33 ** 2, f'{variant}: {layer} outside safe circle'

print('Launcher previews match adaptive icons; masks and themed silhouettes passed')
