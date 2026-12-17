"""Erzeugt Icons und Installer-Bilder aus app/assets/icon-512.png (läuft im GitHub-Build)."""
import os
from PIL import Image, ImageDraw, ImageFont

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, 'build')
src = Image.open(os.path.join(root, 'app', 'assets', 'icon-512.png')).convert('RGBA')

src.resize((512, 512), Image.LANCZOS).save(os.path.join(out, 'icon.png'))
big = Image.open(os.path.join(root, 'app', 'assets', 'icon-1024.png')).convert('RGBA') \
    if os.path.exists(os.path.join(root, 'app', 'assets', 'icon-1024.png')) else src
big.save(os.path.join(out, 'icon.ico'), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])

def font(size, bold=True):
    for p in ('C:/Windows/Fonts/segoeuib.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()

def gradient(w, h, c1, c2):
    img = Image.new('RGB', (w, h)); d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / max(h - 1, 1)
        d.line([(0, y), (w, y)], fill=tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3)))
    return img

# Seitenleiste 164x314 (Installer + Deinstallation)
W, H = 164, 314
side = gradient(W, H, (52, 82, 214), (122, 62, 200))
d = ImageDraw.Draw(side)
for r, a in ((150, 28), (110, 36), (70, 46)):
    d.ellipse((W - r, H - r, W + r // 3, H + r // 3), outline=(255, 255, 255), width=1)
ic = src.resize((96, 96), Image.LANCZOS)
side.paste(ic, ((W - 96) // 2, 34), ic)
f1, f2 = font(26), font(12)
for txt, f, y in (('SyZDraw', f1, 146), ('Vektorgrafik', f2, 184)):
    w = d.textlength(txt, font=f)
    d.text(((W - w) / 2, y), txt, font=f, fill=(255, 255, 255))
side.save(os.path.join(out, 'installerSidebar.bmp'))

# Kopfbild 150x57
hd = Image.new('RGB', (150, 57), (255, 255, 255))
ic2 = src.resize((44, 44), Image.LANCZOS)
hd.paste(ic2, (98, 6), ic2)
hd.save(os.path.join(out, 'installerHeader.bmp'))
print('Assets erzeugt')
# Neubau: deb ohne Empfehlungen
