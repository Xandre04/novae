# Trace the hand-drawn action icons (assets/icone/Pulsanti: light grey strokes on white) into SVG masks.
# Needs Python 3.13 with vtracer and pillow:  py -3.13 tools/trace-buttons.py   (run from the repo root)
# The SVGs are used as CSS masks (class .bi in styles.css), so they take any colour; like and save also get
# a filled version for when they are on.
import io, os, re
import vtracer
from PIL import Image, ImageDraw, ImageFilter

SRC, OUT = 'assets/icone/Pulsanti', 'assets/svg/pulsanti'
ICONS = {  # file of the drawing -> name used in the code
    'Opera_senza_titolo_1.jpg': 'like', 'Opera_senza_titolo.jpg': 'views', 'Opera_senza_titolo_2.jpg': 'comment',
    'Opera_senza_titolo_4.jpg': 'share', 'Opera_senza_titolo_5.jpg': 'repost', 'Opera_senza_titolo_3.jpg': 'save',
    'Opera_senza_titolo_7.jpg': 'hide', 'Opera_senza_titolo_6.jpg': 'report', 'Opera_senza_titolo_8.jpg': 'block',
    '2.jpg': 'notify-on', 'Opera_senza_titolo_22.jpg': 'notify-off', 'Opera_senza_titol32o.jpg': 'close',
}
FILLED = {'like', 'save'}  # these also get a full version (liked, saved)
SIZE = 512  # traced canvas, square, the icon centred with a little air

def ink(f):
    """L mask, 255 = stroke, cropped square around the drawing."""
    m = Image.open(os.path.join(SRC, f)).convert('L').point(lambda v: 255 if v < 240 else 0)
    x0, y0, x1, y1 = m.getbbox()
    side = max(x1 - x0, y1 - y0) * 1.08
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    return m.crop((round(cx - side / 2), round(cy - side / 2), round(cx + side / 2), round(cy + side / 2))).resize((SIZE, SIZE), Image.LANCZOS)

def filled(m):
    """The stroke plus everything it encloses: flood the outside from a corner, keep the rest."""
    b = m.point(lambda v: 255 if v > 100 else 0).convert('L')
    ImageDraw.floodfill(b, (0, 0), 128)
    return b.point(lambda v: 0 if v == 128 else 255)

def trace(mask):
    m = mask.filter(ImageFilter.GaussianBlur(1.2)).point(lambda v: 0 if v > 127 else 255)  # vtracer traces dark pixels
    buf = io.BytesIO(); m.convert('RGB').save(buf, 'PNG')
    svg = vtracer.convert_raw_image_to_svg(buf.getvalue(), img_format='png', colormode='binary', mode='spline',
                                          filter_speckle=6, corner_threshold=60, length_threshold=4.0,
                                          splice_threshold=45, path_precision=1)
    paths = ''
    for tag in re.findall(r'<path [^>]*/>', svg):
        d = re.search(r' d="([^"]+)"', tag)[1]; t = re.search(r'transform="([^"]+)"', tag)
        paths += f'<path d="{d}"' + (f' transform="{t[1]}"' if t else '') + '/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}">{paths}</svg>'

os.makedirs(OUT, exist_ok=True)
for f, name in ICONS.items():
    m = ink(f)
    for suffix, mask in [('', m)] + ([('-fill', filled(m))] if name in FILLED else []):
        out = os.path.join(OUT, f'{name}{suffix}.svg')
        open(out, 'w', encoding='utf-8').write(trace(mask))
        print(out, os.path.getsize(out) // 1024, 'KB')
