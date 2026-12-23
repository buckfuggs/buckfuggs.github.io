#!/usr/bin/python3
"""Pack a level's photo textures into textures/<level>.js (DEV.md, "The realistic look").

  /usr/bin/python3 tools/pack-textures.py kitchen <folder of downloaded materials>

The folder holds one folder a material (its name below), each with col.jpg, nor.jpg (OpenGL kind, green up), rough.jpg and, if there is
one, ao.jpg. Where each came from, all CC0: textures/CREDITS.md. The originals (77 MB) are not kept in the repo. Needs Pillow and numpy.
Written for each: c, the color picture (shadowed a little by the ao); n, the relief's x and y in red and green and the roughness in blue;
mean, the color's average. Pictures are stored bottom row first, as WebGL counts v upwards.
"""
import base64, io, json, os, sys
import numpy as np
from PIL import Image

# name: (folder, share of the picture kept from its top left corner (whole tiles only), quarter turns, pixels a side, quality of c, of n)
SETS = {'kitchen': {
    'floor': ('brown_floor_tiles', 4 / 7, 0, 1024, 80, 82),
    'wall': ('plastered_wall', 1, 0, 1024, 72, 74),
    'teak': ('teak_veneer', 1, 1, 1024, 80, 72),
    'mahogany': ('wood_table_001', 1, 0, 1024, 80, 72),
    'splash': ('Tiles107', 0.5, 0, 512, 82, 84),
    'steel': ('Metal009', 1, 0, 512, 80, 74),
    'granite': ('Granite001A', 1, 0, 1024, 66, 60),
    'rug': ('Carpet015', 1, 0, 512, 80, 80),
    'cloth': ('book_pattern', 1, 0, 512, 78, 76),
}}


def load(path, share, mode='RGB'):
    im = Image.open(path)
    if im.mode.startswith('I'):
        im = Image.fromarray((np.asarray(im).astype('f4') / 257).astype('u1'))
    im = im.convert(mode)
    k = round(im.width * share)
    return im.crop((0, 0, k, k))


def jpeg(a, q):
    b = io.BytesIO()
    Image.fromarray(a).save(b, 'JPEG', quality=q, subsampling=0 if jpeg.full else 2, optimize=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode(), len(b.getvalue())


def main():
    level, src = sys.argv[1], sys.argv[2]
    out, total = {}, 0
    for name, (folder, share, turns, size, qc, qn) in SETS[level].items():
        d = os.path.join(src, folder)
        fit = lambda im: np.asarray(im.resize((size, size), Image.LANCZOS)).astype('f4')
        c, n, r = fit(load(d + '/col.jpg', share)), fit(load(d + '/nor.jpg', share)), fit(load(d + '/rough.jpg', share, 'L'))
        if os.path.exists(d + '/ao.jpg'):
            ao = fit(load(d + '/ao.jpg', share, 'L')) / 255
            c *= (0.4 + 0.6 * ao)[..., None]
        nx, ny = n[..., 0], n[..., 1]
        for _ in range(turns):                 # a quarter turn to the left: the picture, and which way the relief leans
            c, nx, ny, r = np.rot90(c), np.rot90(nx), np.rot90(ny), np.rot90(r)
            nx, ny = 255 - ny, nx
        nn = np.stack([nx, ny, r], -1)
        flat = lambda a: np.ascontiguousarray(np.flipud(np.clip(a + 0.5, 0, 255).astype('u1')))
        jpeg.full = False
        cs, a = jpeg(flat(c), qc)
        jpeg.full = True
        ns, b = jpeg(flat(nn), qn)
        out[name] = {'mean': [round(float(v) / 255, 3) for v in c.reshape(-1, 3).mean(0)], 'c': cs, 'n': ns}
        total += a + b
        print(f'{name:10} {size}  color {a // 1024} KB  relief {b // 1024} KB  mean {out[name]["mean"]}  rough {r.mean() / 255:.2f}')
    path = os.path.join(os.path.dirname(__file__), '..', 'textures', level + '.js')
    with open(path, 'w') as f:
        f.write(f'// Made by tools/pack-textures.py: photo textures for the {level}, all CC0 (textures/CREDITS.md). Do not edit.\n')
        f.write('(window.PHOTOS = window.PHOTOS || {}).' + level + ' = {\n' + ',\n'.join(f'{k}: {json.dumps(v)}' for k, v in out.items()) + '\n};\n')
    print('pictures', total // 1024, 'KB; file', os.path.getsize(path) // 1024, 'KB')


main()
