"""Convierte las capturas de tools/escenas.js a WebP y rasteriza la ficha de datos (PDF)."""
import subprocess, pathlib
from PIL import Image
d = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'escenas'
subprocess.run(['pdftoppm', '-f', '1', '-l', '1', '-png', '-scale-to-x', '900', '-scale-to-y', '-1',
                str(d.parent.parent / 'docs' / 'Jano-datos-tarjetas-empresa.pdf'), str(d / 'ficha-datos')], check=True)
for p in d.glob('*.png'):
    im = Image.open(p).convert('RGB')
    name = 'ficha-datos' if p.stem.startswith('ficha-datos') else p.stem
    im.save(d / (name + '.webp'), 'WEBP', quality=88, method=6)
    p.unlink()
    print(name, im.size)
