"""Draws every icon the stores and phones need from one mark: a K, with the key line highlighted.
Needs rsvg-convert and Pillow. Run from the project folder: python3 tools/brand/make-icons.py"""
import os, subprocess, tempfile
from PIL import Image

# The K of Schibsted Grotesk Black (SIL Open Font License), 1000 units per em.
K = 'M61.0 0.0V-703.1H261.2V-445.8L508.3 -703.1H746.6L494.1 -443.8L774.9 0.0H548.3L360.8 -311.0L261.2 -207.5V0.0Z'
LEFT, RIGHT, CAP = 61, 775, 703.1
BLUE, YELLOW, WHITE, BLACK = '#1B3BD6', '#FFE84D', '#FFFFFF', '#000000'

def mark(size, cap, out, inside, band, bg=None, reach=None, cut=False):
    """`reach` is how far the highlight goes past the K on each side. None means over the edge of the picture."""
    s = cap / CAP
    x, y = (size - (LEFT + RIGHT) * s) / 2, (size + cap) / 2
    w, h, mid = (RIGHT - LEFT) * s, cap * 0.25, size / 2 + cap * 0.145
    if reach is None:
        a, b, slope = -size * 0.2, size * 1.2, 0
    else:
        a, b, slope = size / 2 - w / 2 - reach, size / 2 + w / 2 + reach, h * 0.22
    turn = f'rotate(-4 {size/2} {size/2})'
    line = f'M{a+slope:.1f} {mid-h/2:.1f}H{b:.1f}L{b-slope:.1f} {mid+h/2:.1f}H{a:.1f}Z'
    letter = f'<path transform="translate({x:.2f} {y:.2f}) scale({s:.5f})" d="{K}"'
    body = f'<rect width="{size}" height="{size}" fill="{bg}"/>' if bg else ''
    if cut:
        # One colour only: where the highlight and the letter meet, both are left out.
        body += f'''<defs><mask id="m"><rect width="{size}" height="{size}" fill="#fff"/><g clip-path="url(#l)">{letter} fill="#000"/></g></mask><mask id="n"><rect width="{size}" height="{size}" fill="#fff"/><path transform="{turn}" d="{line}" fill="#000"/></mask>
<clipPath id="l"><path transform="{turn}" d="{line}"/></clipPath></defs><g mask="url(#m)"><path transform="{turn}" d="{line}" fill="{out}"/></g><g mask="url(#n)">{letter} fill="{out}"/></g>'''
    else:
        body += f'<defs><clipPath id="l"><path transform="{turn}" d="{line}"/></clipPath></defs><path transform="{turn}" d="{line}" fill="{band}"/>{letter} fill="{out}"/><g clip-path="url(#l)">{letter} fill="{inside}"/></g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}">{body}</svg>'

def save(path, svg, px, solid=False):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with tempfile.NamedTemporaryFile('w', suffix='.svg', delete=False) as f: f.write(svg)
    subprocess.run(['rsvg-convert', '-w', str(px), '-h', str(px), f.name, '-o', path], check=True)
    os.unlink(f.name)
    im = Image.open(path)
    # Apple does not accept see-through icons.
    (im.convert('RGB') if solid else im.convert('RGBA')).save(path, optimize=True)

main = mark(1024, 660, WHITE, BLACK, YELLOW, BLUE)
save('assets/icon.png', main, 1024, True)
save('assets/icon-dark.png', mark(1024, 660, WHITE, BLACK, YELLOW, '#0B0F24'), 1024, True)
save('assets/icon-tinted.png', mark(1024, 660, WHITE, BLACK, '#A8A8A8', BLACK), 1024, True)
save('assets/android-icon-foreground.png', mark(1024, 415, WHITE, BLACK, YELLOW), 1024)
save('assets/android-icon-monochrome.png', mark(1024, 415, WHITE, WHITE, WHITE, reach=70, cut=True), 1024)
save('assets/notification-icon.png', mark(96, 72, WHITE, WHITE, WHITE, reach=8, cut=True), 96)
save('assets/splash-icon.png', mark(1024, 560, WHITE, BLACK, YELLOW, reach=90), 1024)
save('assets/favicon.png', main, 64)
save('store/google-play/icon-512.png', main, 512, True)
save('store/apple/icon-1024.png', main, 1024, True)
# For the web version: the mark stays inside the safe middle, because phones cut these icons into circles.
save('store/web/icon-512.png', mark(1024, 470, WHITE, BLACK, YELLOW, BLUE), 512, True)
save('store/web/icon-192.png', mark(1024, 560, WHITE, BLACK, YELLOW, BLUE), 192, True)
save('store/web/icon.png', main, 64)
