"""由 Natural Earth（公有领域）生成 src/terrain.json：山脉、沙漠、植被、冰原的纹样落点。
用法：python scripts/terrain.py 目录   目录里放 ne_50m_geography_regions_polys 和 ne_50m_land .geojson
纹样落点按 6°、3°、1.5° 三级加密，页面随缩放逐级显示。"""
import json, math, sys
from pathlib import Path

D = Path(sys.argv[1])
load = lambda n: json.loads((D / f'ne_{n}.geojson').read_text(encoding='utf8'))['features']
get = lambda f, k: f['properties'].get(k) or f['properties'].get(k.lower()) or f['properties'].get(k.upper())


def polys(g):
    return [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates'] if g['type'] == 'MultiPolygon' else []


def boxed(ps):
    return [(min(x for x, *_ in p[0]), min(c[1] for c in p[0]), max(x for x, *_ in p[0]), max(c[1] for c in p[0]), p) for p in ps]


def hit(boxes, x, y):
    for a, b, c, d, p in boxes:
        if a <= x <= c and b <= y <= d:
            inside = False
            for ring in p:
                for (x1, y1, *_), (x2, y2, *_) in zip(ring, ring[1:]):
                    if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
                        inside = not inside
            if inside:
                return True
    return False


regions = load('50m_geography_regions_polys')
pick = lambda *c: boxed([p for f in regions if get(f, 'FEATURECLA') in c for p in polys(f['geometry'])])
land = boxed([p for f in load('50m_land') for p in polys(f['geometry'])])
mountain, desert = pick('Range/mtn', 'Foothills'), pick('Desert')
# 植被没有现成的公有领域边界，用经纬度方框圈出大致分布，只作示意
taiga = [(-150, 52, -62, 64), (12, 58, 60, 66), (60, 55, 140, 66)]
jungle = [(-76, -11, -50, 4), (9, -5, 29, 4), (96, -8, 120, 6), (98, 11, 108, 21), (131, -8, 150, -3), (-92, 13, -83, 18), (-13, 5, 8, 9)]
within = lambda bs, x, y: any(a <= x <= c and b <= y <= d for a, b, c, d in bs)

out = {k: [] for k in ('mountain', 'desert', 'taiga', 'jungle', 'ice')}
step = 1.5
for j in range(int(-88 / step), int(84 / step) + 1):
    for i in range(int(-180 / step), int(180 / step)):
        level = 0 if i % 4 == 0 and j % 4 == 0 else 1 if i % 2 == 0 and j % 2 == 0 else 2
        wob = math.sin(i * 12.9898 + j * 78.233) * 43758.5453
        wob -= math.floor(wob)
        cell = step * (4 >> level)
        x = i * step + (wob - .5) * cell * .75 + (cell / 2 if j // (4 >> level) % 2 else 0)
        y = j * step + (wob * 7 % 1 - .5) * cell * .55
        if not hit(land, x, y):
            continue
        kind = ('ice' if y < -66 or (-55 < x < -25 and y > 65 and level < 2) else 'mountain' if hit(mountain, x, y) else 'desert' if hit(desert, x, y)
                else 'jungle' if within(jungle, x, y) else 'taiga' if within(taiga, x, y) else None)
        if kind and not (kind == 'ice' and level == 2):
            out[kind].append([round(x, 1), round(y, 1), level])


dst = Path(__file__).resolve().parent.parent / 'src/terrain.json'
dst.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf8', newline='\n')
print({k: len(v) for k, v in out.items()}, dst.stat().st_size, '字节')
