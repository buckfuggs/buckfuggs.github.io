#!/usr/bin/python3
"""Pack photo textures into textures/<name>.js, one file each (DEV.md, "The realistic look").

  /usr/bin/python3 tools/pack-textures.py <folder of downloaded materials> [<another>] [-- name name ...]

The folders hold one folder a material (named below), each with col.jpg, nor.jpg (OpenGL kind, green up), rough.jpg and, if there is
one, ao.jpg. Where each came from, all CC0: textures/CREDITS.md. The originals are not kept in the repo. Needs Pillow and numpy.
Written for each: c, the color picture (shadowed a little by the ao); n, the relief's x and y in red and green and the roughness in blue;
mean, the color's average. Pictures are stored bottom row first, as WebGL counts v upwards.
"""
import base64, io, json, os, sys
import numpy as np
from PIL import Image

# name: (folder, share of the picture kept from its top left corner (whole tiles only), quarter turns, pixels a side, quality of c, of n,
#        pale: its average brought to this grey, for one that is always drawn in the box's own color; None: its own colors; a pair: and
#        this much of its contrast, for a dark one brought up)
MATS = {
    'floor': ('brown_floor_tiles', 4 / 7, 0, 1024, 80, 82, None),
    'wall': ('plastered_wall', 1, 0, 1024, 72, 74, None),
    'teak': ('teak_veneer', 1, 1, 1024, 80, 72, None),
    'mahogany': ('wood_table_001', 1, 0, 1024, 80, 72, None),
    'splash': ('Tiles107', 0.5, 0, 512, 82, 84, None),
    'steel': ('Metal009', 1, 0, 512, 80, 74, None),
    'granite': ('Granite001A', 1, 0, 1024, 66, 60, None),
    'rug': ('Carpet015', 1, 0, 512, 80, 80, None),
    'cloth': ('book_pattern', 1, 0, 512, 78, 76, None),
    'carpet': ('Carpet016', 1, 0, 512, 74, 74, 0.62),
    'weave': ('Fabric061', 0.5, 0, 512, 70, 70, 0.62),
    'fluff': ('polar_fleece', 1, 0, 512, 74, 74, 0.66),
    'planks': ('wood_floor_deck', 1, 0, 1024, 80, 76, (0.6, 0.62)),
    'boards': ('brown_planks_09', 1, 0, 1024, 76, 74, 0.6),
    'pine': ('coated_pine', 1, 1, 1024, 80, 70, (0.64, 0.5)),
    'ply': ('plywood', 1, 1, 512, 78, 72, 0.62),
    'osb': ('Chipboard004', 1, 0, 1024, 74, 68, 0.62),
    'card': ('Cardboard004', 1, 0, 512, 78, 76, 0.64),
    'popcorn': ('Plaster003', 1, 0, 512, 74, 76, 0.7),
    'concrete': ('concrete_floor_worn_001', 1, 0, 1024, 76, 72, 0.6),
    'brick': ('red_brick_03', 1, 0, 512, 76, 74, None),
    'stone': ('stone_wall_04', 1, 0, 1024, 76, 74, 0.55),
    'dirt': ('brown_mud_dry', 1, 0, 512, 72, 70, 0.55),
}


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
    args = sys.argv[1:]
    k = args.index('--') if '--' in args else len(args)
    srcs, names = args[:k], args[k + 1:] or list(MATS)
    total = 0
    for name in names:
        folder, share, turns, size, qc, qn, pale = MATS[name]
        d = next(os.path.join(s, folder) for s in srcs if os.path.isdir(os.path.join(s, folder)))
        fit = lambda im: np.asarray(im.resize((size, size), Image.LANCZOS)).astype('f4')
        c, n, r = fit(load(d + '/col.jpg', share)), fit(load(d + '/nor.jpg', share)), fit(load(d + '/rough.jpg', share, 'L'))
        if os.path.exists(d + '/ao.jpg'):
            ao = fit(load(d + '/ao.jpg', share, 'L')) / 255
            c *= (0.4 + 0.6 * ao)[..., None]
        if pale:
            pale, k = pale if isinstance(pale, tuple) else (pale, 1)
            c *= pale * 255 / c.reshape(-1, 3).mean(0)
            grey = c.mean(-1, keepdims=True)
            c = pale * 255 * (1 - k) + k * (grey + (c - grey) * 0.35)                       # (a dark brown one brought up would show blue and yellow streaks)
            c = 255 - np.where(c < 215, 255 - c, 40 * np.exp(-(c - 215) / 40))      # (the brightest eased off, not cut)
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
        one = {'mean': [round(float(v) / 255, 3) for v in c.reshape(-1, 3).mean(0)], 'c': cs, 'n': ns}
        total += a + b
        print(f'{name:10} {size}  color {a // 1024} KB  relief {b // 1024} KB  mean {one["mean"]}  rough {r.mean() / 255:.2f}')
        with open(os.path.join(os.path.dirname(__file__), '..', 'textures', name + '.js'), 'w') as f:
            f.write('// Made by tools/pack-textures.py: a photo texture, CC0 (textures/CREDITS.md). Do not edit.\n')
            f.write('(window.PHOTOS = window.PHOTOS || {}).' + name + ' = ' + json.dumps(one) + ';\n')
    print('pictures', total // 1024, 'KB')


main()
