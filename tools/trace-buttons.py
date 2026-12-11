# Trace the hand-drawn action icons (assets/icone/Pulsanti: light grey strokes on white) into SVG masks.
# Needs Python 3.13 with vtracer and pillow:  py -3.13 tools/trace-buttons.py   (run from the repo root)
# The SVGs are used as CSS masks (class .bi in styles.css), so they take any colour; like and save also get
# a filled version for when they are on.
import io, os, re, sys
import vtracer
from PIL import Image, ImageChops, ImageDraw, ImageFilter

SRC, OUT = 'assets/icone/Pulsanti', 'assets/svg/pulsanti'
ICONS = {  # file of the drawing -> name used in the code
    'Opera_senza_titolo_1.jpg': 'like', 'Opera_senza_titolo.jpg': 'views', 'Opera_senza_titolo_2.jpg': 'comment',
    'Opera_senza_titolo_4.jpg': 'share', 'Opera_senza_titolo_5.jpg': 'repost', 'Opera_senza_titolo_3.jpg': 'save',
    'Opera_senza_titolo_7.jpg': 'hide', 'Opera_senza_titolo_6.jpg': 'report', 'Opera_senza_titolo_8.jpg': 'block',
    '2.jpg': 'notify-on', 'Opera_senza_titolo_22.jpg': 'notify-off', 'Opera_senza_titol32o.jpg': 'close',
}
FILLED = {'like', 'save'}  # these also get a full version (liked, saved)
# Per-icon (threshold, pad, morph_r) calibrated to match like/comment (~17px / 3.3% stroke)
CALIB = {
    'views': (240, 1.08, 1.5), 'repost': (240, 1.22, 2.0), 'save': (240, 1.27, 3.0),
    'share': (245, 1.18, -2.5), 'notify-on': (240, 1.18, 0.5), 'notify-off': (240, 1.18, 1.0),
}
SIZE = 512  # traced canvas, square, the icon centred with a little air

def morph(crop, r):
    """Isotropic circular dilation (r > 0) or erosion (r < 0) in 0.5 px steps at SIZE."""
    if not r:
        return crop.resize((SIZE, SIZE), Image.LANCZOS)
    s = SIZE * 2
    src = crop.resize((s, s), Image.LANCZOS).point(lambda v: 255 if v > 127 else 0)
    R, op = round(abs(r) * 2), (ImageChops.lighter if r > 0 else ImageChops.darker)
    out = src.copy()
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1):
            if dx * dx + dy * dy <= R * R and (dx or dy):
                out = op(out, ImageChops.offset(src, dx, dy))
    return out.resize((SIZE, SIZE), Image.LANCZOS)

def ink(f, name=''):
    """L mask, 255 = stroke, cropped square around the drawing."""
    thr, pad, r = CALIB.get(name, (240, 1.08, 0.0))
    m = Image.open(os.path.join(SRC, f)).convert('L').point(lambda v: 255 if v < thr else 0)
    x0, y0, x1, y1 = m.getbbox()
    side = max(x1 - x0, y1 - y0) * pad
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    crop = m.crop((round(cx - side / 2), round(cy - side / 2), round(cx + side / 2), round(cy + side / 2)))
    return morph(crop, r)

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
only = set(sys.argv[1:])
for f, name in ICONS.items():
    if only and name not in only:
        continue
    m = ink(f, name)
    for suffix, mask in [('', m)] + ([('-fill', filled(m))] if name in FILLED else []):
        out = os.path.join(OUT, f'{name}{suffix}.svg')
        open(out, 'w', encoding='utf-8').write(trace(mask))
        print(out, os.path.getsize(out) // 1024, 'KB')
