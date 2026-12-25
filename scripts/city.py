"""由 OpenStreetMap（© OpenStreetMap 贡献者，ODbL）生成城市街区图 src/cities.json。
用法：python scripts/city.py 目录 [城市 …]
目录里放 london.json、tokyo.json、paris.json、shanghai.json，用 Overpass 接口按 CITIES 里的范围取：
[out:json][timeout:90][bbox:南,西,北,东];(way[highway~"^(motorway|trunk|primary|secondary)$"];way[railway=rail][!service];
way[natural=coastline];way[natural=water];relation[natural=water];way[leisure=park];relation[leisure=park];way[natural=heath];);out geom qt;
"""
import json, math, sys
from collections import defaultdict
from pathlib import Path

D, OUT = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'src/cities.json'
# 范围：西、南、东、北；view：初始视野的中心和经度跨度；marks：图上的地标（经度、纬度、中文、英文、类别）
CITIES = {
    'london': {'name': '伦敦', 'en': 'London', 'box': [-.33, 51.405, .03, 51.585], 'view': [-.105, 51.515, .2], 'marks': [
        [-.1636, 51.5075, '海德公园', 'Hyde Park', 'park'], [-.1537, 51.5322, '摄政公园', "Regent's Park", 'park'], [-.165, 51.5631, '汉普斯特德荒原', 'Hampstead Heath', 'park'],
        [-.1217, 51.5035, '泰晤士河', 'River Thames', 'river'], [-.2, 51.468, '泰晤士河', 'River Thames', 'river'], [-.0931, 51.5146, '伦敦城', 'City of London', 'area'], [-.131, 51.5135, '苏活', 'Soho', 'area'],
        [-.1333, 51.4985, '威斯敏斯特', 'Westminster', 'area'], [-.0692, 51.5174, '白教堂', 'Whitechapel', 'area'], [-.0762, 51.5082, '伦敦塔', 'Tower of London', 'area']]},
    'tokyo': {'name': '东京', 'en': 'Tokyo', 'box': [139.621, 35.55, 139.878, 35.77], 'view': [139.745, 35.684, .135], 'marks': [
        [139.7521, 35.6845, '皇居', 'Imperial Palace', 'park'], [139.7725, 35.716, '上野', 'Ueno', 'area'], [139.6965, 35.672, '代代木公园', 'Yoyogi Park', 'park'], [139.8045, 35.7, '隅田川', 'Sumida River', 'river'],
        [139.7075, 35.7348, '池袋', 'Ikebukuro', 'area'], [139.79, 35.63, '东京湾', 'Tokyo Bay', 'river'], [139.8475, 35.69, '荒川', 'Arakawa River', 'river']]},
    'paris': {'name': '巴黎', 'en': 'Paris', 'box': [2.221, 48.81, 2.438, 48.91], 'view': [2.342, 48.86, .135], 'marks': [
        [2.2508, 48.8647, '布洛涅森林', 'Bois de Boulogne', 'park'], [2.3372, 48.8469, '卢森堡公园', 'Jardin du Luxembourg', 'park'], [2.2945, 48.8583, '埃菲尔铁塔', 'Eiffel Tower', 'area'], [2.3942, 48.8611, '拉雪兹神父公墓', 'Père Lachaise', 'park'],
        [2.3475, 48.8547, '西岱岛', 'Île de la Cité', 'area'], [2.3105, 48.8635, '塞纳河', 'Seine', 'river'], [2.3238, 48.8425, '蒙帕纳斯', 'Montparnasse', 'area'], [2.3388, 48.861, '卢浮宫', 'Louvre', 'area']]},
    'shanghai': {'name': '上海', 'en': 'Shanghai', 'box': [121.395, 31.17, 121.545, 31.28], 'view': [121.476, 31.234, .085], 'marks': [
        [121.485, 31.225, '老城厢', 'Old City', 'area'], [121.4995, 31.2389, '陆家嘴', 'Lujiazui', 'area'], [121.4945, 31.231, '黄浦江', 'Huangpu River', 'river'], [121.4735, 31.2316, '人民广场', "People's Square", 'park'], [121.4585, 31.2465, '苏州河', 'Suzhou Creek', 'river']]}}
K = 1e4  # 坐标保留 0.0001 度，约十米


def slim(p, tol):
    """道格拉斯－普克抽稀。"""
    keep, todo = {0, len(p) - 1}, [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop()
        (x1, y1), (x2, y2) = p[a], p[b]
        l, far, at = math.hypot(x2 - x1, y2 - y1), 0, 0
        for i in range(a + 1, b):
            x, y = p[i]
            d = abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / l if l else math.hypot(x - x1, y - y1)
            if d > far:
                far, at = d, i
        if far > tol:
            keep.add(at)
            todo += [(a, at), (at, b)]
    return [p[i] for i in sorted(keep)]


def join(lines):
    """把首尾相接的线段连成长线。"""
    lines, ends = [list(l) for l in lines if len(l) > 1], defaultdict(set)
    for i, l in enumerate(lines):
        ends[l[0]].add(i), ends[l[-1]].add(i)
    used, out = set(), []
    for i, l in enumerate(lines):
        if i in used:
            continue
        used.add(i)
        for _ in range(2):
            while l[0] != l[-1]:
                j = next((j for j in ends[l[-1]] if j not in used), None)
                if j is None:
                    break
                used.add(j)
                l += lines[j][1:] if lines[j][0] == l[-1] else lines[j][-2::-1]
            l.reverse()
        out.append(l)
    return out


def clip_ring(r, box):
    """按矩形裁剪多边形。"""
    for axis, limit, sign in ((0, box[0], 1), (0, box[2], -1), (1, box[1], 1), (1, box[3], -1)):
        out = []
        for a, b in zip(r, r[1:] + r[:1]):
            da, db = (a[axis] - limit) * sign, (b[axis] - limit) * sign
            if da >= 0:
                out.append(a)
            if (da >= 0) != (db >= 0):
                t = da / (da - db)
                out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        r = out
        if not r:
            return r
    return r


def clip_line(l, box):
    out, now = [], []
    for a, b in zip(l, l[1:]):
        t0, t1, (dx, dy) = 0, 1, (b[0] - a[0], b[1] - a[1])
        for p, q in ((-dx, a[0] - box[0]), (dx, box[2] - a[0]), (-dy, a[1] - box[1]), (dy, box[3] - a[1])):
            if p == 0:
                if q < 0:
                    t0, t1 = 1, 0
            elif p < 0:
                t0 = max(t0, q / p)
            else:
                t1 = min(t1, q / p)
        if t0 > t1:
            continue
        s, e = (a[0] + dx * t0, a[1] + dy * t0), (a[0] + dx * t1, a[1] + dy * t1)
        if not now or now[-1] != s:
            now = [s]
            out.append(now)
        now.append(e)
    return [l for l in out if len(l) > 1]


def coast(lines, box):
    """海岸线左岸是陆地。沿图框逆时针把陆地补成封闭的多边形。"""
    w, s, e, n = box
    W, H = e - w, n - s

    def at(p):
        x, y = p
        d = [(abs(y - s), x - w), (abs(x - e), W + y - s), (abs(y - n), W + H + e - x), (abs(x - w), 2 * W + H + n - y)]
        return min(d)[1]

    rings, open_ = [], []
    for l in join(lines):
        if l[0] == l[-1]:
            r = clip_ring(l[:-1], box)
            if r:
                rings.append(r)
        else:
            open_ += clip_line(l, box)
    corners = [(W, (e, s)), (W + H, (e, n)), (2 * W + H, (w, n)), (2 * W + 2 * H, (w, s))]
    P = 2 * (W + H)
    while open_:
        ring = open_.pop()
        for _ in range(500):
            here = at(ring[-1])
            gap = lambda l: (at(l[0]) - here) % P
            nxt = min(open_ + [ring], key=gap)
            ring += [c for t, c in sorted(corners, key=lambda c: (c[0] - here) % P) if (t - here) % P < gap(nxt)]
            if nxt is ring:
                break
            open_.remove(nxt)
            ring += nxt
        rings.append(ring)
    return rings


def area(r):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))) / 2


def code(lines, closed):
    out = []
    for l in lines:
        q = [(round(x * K), round(-y * K)) for x, y in l]
        px, py = q[0]
        step = []
        for x, y in q[1:]:
            if (x, y) != (px, py):
                step.append(f'{x - px} {y - py}')
                px, py = x, y
        if len(step) > closed:
            out.append(f'M{q[0][0]} {q[0][1]}l' + ' '.join(step).replace(' -', '-') + 'z' * closed)
    return ''.join(out)


def build(key):
    c, items = CITIES[key], json.loads((D / f'{key}.json').read_text(encoding='utf8'))['elements']
    box = c['box']
    line = lambda g: [(p['lon'], p['lat']) for p in g if p]
    rings, roads = defaultdict(list), defaultdict(list)
    for e in items:
        t = e.get('tags', {})
        if e['type'] == 'relation' or 'leisure' in t or t.get('natural') in ('water', 'heath'):
            kind = 'water' if t.get('natural') == 'water' else 'park'
            if e['type'] == 'way':
                rings[kind].append(line(e['geometry']))
            else:
                for role in ('outer', 'inner'):
                    rings[kind] += [l for l in join([line(m['geometry']) for m in e['members'] if m['type'] == 'way' and (m.get('role') or 'outer') == role and m.get('geometry')]) if l[0] == l[-1]]
        elif t.get('natural') == 'coastline':
            roads['coast'].append(line(e['geometry']))
        elif t.get('railway') and t.get('tunnel') != 'yes':
            roads['rail'].append(line(e['geometry']))
        elif t.get('highway') in ('trunk', 'primary'):
            roads['main'].append(line(e['geometry']))
        elif t.get('highway') == 'secondary':
            roads['minor'].append(line(e['geometry']))
    out = {k: c[k] for k in ('name', 'en', 'box', 'view', 'marks')}
    for kind, small in (('water', 1.2e-6), ('park', 4e-6)):
        rs = [r for r in (clip_ring(r[:-1], box) for r in rings[kind] if len(r) > 3) if len(r) > 2 and area(r) > small]
        out[kind] = code([slim(r[:len(r) // 2 + 1], 1.2e-4)[:-1] + slim(r[len(r) // 2:] + r[:1], 1.2e-4)[:-1] for r in rs], 1)
    if roads['coast']:
        out['land'] = code([slim(r + r[:1], 1.2e-4)[:-1] for r in coast(roads['coast'], box) if area(r) > 1e-6], 1)
    for kind, tol, cell in (('main', 1.5e-4, 3e-4), ('minor', 1.8e-4, 3e-4), ('rail', 2e-4, 7e-4)):
        # 上下行和并排的线路只留一条：走过的格子不再画
        seen, lines = set(), []
        for l in sorted(join([p for r in roads[kind] for p in clip_line(r, box)]), key=len, reverse=True):
            dense = [l[0]]
            for a, b in zip(l, l[1:]):
                n = max(1, int(math.dist(a, b) / cell))
                dense += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
            run, mine = [], set()
            for p in dense:
                g = (round(p[0] / cell), round(p[1] / cell))
                busy = any((g[0] + i, g[1] + j) in seen for i in (-1, 0, 1) for j in (-1, 0, 1))
                mine.add(g)
                if busy:
                    # 接上路口，不留缺口
                    if len(run) > 1:
                        lines.append(run + [p])
                    run = [p]
                else:
                    run.append(p)
            if len(run) > 1:
                lines.append(run)
            seen |= mine
        out[kind] = code([slim(l, tol) for l in lines if sum(math.dist(a, b) for a, b in zip(l, l[1:])) > cell * 3.5], 0)
    print(c['name'], {k: f'{len(v) // 1024}KB' for k, v in out.items() if isinstance(v, str) and k not in ('name', 'en')})
    return out


done = json.loads(OUT.read_text(encoding='utf8')) if OUT.exists() else {}
for key in sys.argv[2:] or CITIES:
    done[CITIES[key]['name']] = build(key)
OUT.write_text(json.dumps(done, ensure_ascii=False, separators=(',', ':')), encoding='utf8', newline='\n')
print(OUT.stat().st_size // 1024, 'KB')
