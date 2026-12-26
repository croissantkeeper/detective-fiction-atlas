#!/usr/bin/env python3
"""数据校验与导出，仅用标准库。

  python scripts/data.py check   校验 data/
  python scripts/data.py build   校验，并生成 src/books.json、src/topics.json 与 exports/

data/ 是唯一数据源；生成的文件不要手改，也不提交。
"""
import csv
import json
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENGLISH = {}  # load() 读入的英文版文字，build() 合成 src/english.json
DATA, OUT = ROOT / 'data', ROOT / 'exports'
CONTINENTS = {'亚洲', '欧洲', '非洲', '北美洲', '南美洲', '大洋洲', '南极洲'}
REGIONS = CONTINENTS | {'日本', '中国', '世界'}
GRADES = {'原著', '出版方', '目录', '二手'}
MAPPED = {'原著', '出版方'}  # 默认上图的来源等级
YEARS = (1820, 2025)  # 与 src/main.jsx 的年代滑块一致
TYPES = {'id': int, 'title': str, 'author': str, 'year': int, 'region': str, 'continent': str,
         'country': str, 'tags': list, 'intro': str, 'keys': str, 'scenes': list, 'meta': dict}
OPTIONAL = {'detective', 'editions', 'en'}  # en 是通行英文书名


def latin(s):
    return isinstance(s, str) and s == s.strip() != '' and not any('\u3000' <= c <= '\u9fff' for c in s)


def check_english(e, books, places, names, topics):
    """英文版要和中文数据一一对应：缺译、多余、混入中文都算错。"""
    bad = []

    def match(kind, need, have):
        bad.extend(f'english/{kind}.json 缺 {x}' for x in sorted(need - set(have), key=str))
        bad.extend(f'english/{kind}.json 多出 {x}' for x in sorted(set(have) - need, key=str))
        bad.extend(f'english/{kind}.json 的 {k} 应为英文' for k, v in have.items() if isinstance(v, str) and not latin(v))

    foreign = lambda xs: {x for x in xs if x and not latin(x)}
    match('tags', foreign(t for b in books for t in b['tags']), e['tags'])
    match('roles', foreign(s['role'] for b in books for s in b['scenes']), e['roles'])
    match('kinds', {p['kind'] for p in places.values()}, e['kinds'])
    match('countries', foreign(b['country'] for b in books), e['countries'])
    match('books', {str(b['id']) for b in books}, e['books'])
    match('topics', {t['id'] for t in topics}, e['topics'])
    for b in books:
        x = e['books'].get(str(b['id']), {})
        if not latin(x.get('intro')):
            bad.append(f'english/books.json 的 {b["id"]} 缺英文简介')
        if ('title' in x) == bool(latin(b['title']) or b.get('en')) or not latin(x.get('title', 'x')):
            bad.append(f'english/books.json 的 {b["id"]}：没有通行英译名（en）的才写暂译 title，且应为英文')
        if not latin(b['author']) and not latin(names.get(b['author'])):
            bad.append(f'names.json 缺作家 {b["author"]} 的西文名')
    bad += [f'places.json 的 {p["name"]} 缺 en' for p in places.values() if not latin(p['name']) and not latin(p.get('en'))]
    for t in topics:
        x = e['topics'].get(t['id'])
        if x and (len(x['text']) != len(t['text']) or len(x['scenes']) != len(t['scenes']) or {str(b['id']) for b in t['books']} != set(x['notes'])):
            bad.append(f'english/topics.json 的 {t["id"]} 与专题条目对不上')
    return bad


def unique(pairs):
    out = {}
    for k, v in pairs:
        if k in out:
            raise ValueError(f'重复的键：{k}')
        out[k] = v
    return out


def load():
    errors, books = [], []

    def read(path):
        try:
            return json.loads(path.read_text(encoding='utf-8'), object_pairs_hook=unique)
        except ValueError as e:
            errors.append(f'{path.relative_to(ROOT).as_posix()}：{e}')
            return {}

    places, sources, aliases, names, spots = (read(DATA / f'{n}.json') for n in ('places', 'sources', 'aliases', 'names', 'spots'))
    for path in sorted(DATA.glob('books/*.json')):
        b = read(path)
        if b:
            books.append(b)
            errors += [f'{path.name}：{e}' for e in check_book(b, path.stem, places, sources, aliases, spots)]
    for field in ('id', 'title'):
        seen = set()
        for b in books:
            v = b.get(field)
            if v in seen:
                errors.append(f'{field} 重复：{v}')
            seen.add(v)
    used = {s.get('place') for b in books for s in b.get('scenes', [])}
    refs = {s.get('source') for b in books for s in b.get('scenes', []) + b.get('editions', [])}
    errors += [f'places.json：{k} 没有作品使用' for k in places if k not in used]
    errors += [f'sources.json：{k} 没有作品使用' for k in sources if k not in refs]
    spots = {}
    errors += [f'places.json：{k} 的 en 应为西文地名' for k, p in places.items() if 'en' in p and not latin(p['en'])]
    for k, p in places.items():
        lng, lat = p.get('lng'), p.get('lat')
        if not p.get('name') or not p.get('kind'):
            errors.append(f'places.json：{k} 缺少 name 或 kind')
        if (lng is None) != (lat is None):
            errors.append(f'places.json：{k} 经纬度必须同时填写或同时为 null')
        elif lng is not None:
            if not (-180 <= lng <= 180 and -90 <= lat <= 90):
                errors.append(f'places.json：{k} 经纬度超出范围')
            if not str(p.get('geo', '')).startswith('https://'):
                errors.append(f'places.json：{k} 有坐标但缺少坐标出处')
            if spots.setdefault(p.get('name'), (lng, lat)) != (lng, lat):
                errors.append(f'places.json：同名地点“{p.get("name")}”坐标不一致，网页会把它们合并')
    for k, s in sources.items():
        if not str(s.get('url', '')).startswith('https://'):
            errors.append(f'sources.json：{k} 需要 https 链接')
    topics, ids = [], {b.get('id') for b in books}
    for path in sorted(DATA.glob('topics/*.json')):
        t = read(path)
        if t:
            topics.append(t)
            errors += [f'topics/{path.name}：{e}' for e in check_topic(t, path.stem, ids)]
    authors = {b.get('author') for b in books}
    errors += [f'aliases.json：没有作家“{a}”' for a in aliases.get('authors', {}) if a not in authors]
    errors += check_detectives(read(DATA / 'detectives.json'), books, places)
    errors += [f'names.json：没有作家“{a}”' for a in names if a not in authors]
    errors += [f'names.json：{a} 的西文名不对' for a, v in names.items() if not latin(v)]
    if errors:
        print('\n'.join('✗ ' + e for e in errors), file=sys.stderr)
        sys.exit(f'共 {len(errors)} 处问题，未生成任何文件')
    english = {n: read(DATA / f'english/{n}.json') for n in ('books', 'roles', 'tags', 'kinds', 'countries', 'topics')}
    if not errors:
        errors += check_english(english, books, places, names, topics)
    ENGLISH.update(english, places={p['name']: p['en'] for p in places.values() if p.get('en')})
    return sorted(books, key=lambda b: b['id']), places, sources, sorted(topics, key=lambda t: t['order'])


def check_detectives(people, books, places):
    bad, cast, have = [], (ROOT / 'src/Figure.jsx').read_text(encoding='utf-8'), {b.get('detective') for b in books}
    for k, d in people.items():
        if k not in have:
            bad.append(f'detectives.json：没有作品的 detective 是“{k}”')
        if not latin(d.get('en', '')):
            bad.append(f'detectives.json：{k} 的 en 应为西文名')
        if set(d) == {'en'}:
            continue
        # 有剪影的，外形描写要有出处，据点要有他的作品
        if set(d) - {'short'} != {'en', 'place', 'figure', 'look', 'look_en', 'url'} or not all(d.values()):
            bad.append(f'detectives.json：{k} 有剪影时要写齐 place、figure、look、look_en、url')
            continue
        if not d['url'].startswith('https://') or not latin(d['look_en']):
            bad.append(f'detectives.json：{k} 的 url 应为 https 链接，look_en 应为英文')
        if f"\n {d['figure']}:[" not in cast:
            bad.append(f'src/Figure.jsx 里没有剪影 {d["figure"]}')
        if not any(b.get('detective') == k and places.get(s.get('place'), {}).get('name') == d['place'] and s.get('grade') in MAPPED
                   for b in books for s in b.get('scenes', [])):
            bad.append(f'detectives.json：{k} 没有写到“{d["place"]}”的上图作品')
    return bad


def check_topic(t, stem, ids):
    kinds = {'id': str, 'title': str, 'en': str, 'lead': str, 'year': int, 'region': str, 'cover': str, 'order': int,
             'text': list, 'scenes': list, 'books': list}
    bad = [f'{k} 缺失或类型不对' for k, v in kinds.items() if type(t.get(k)) is not v]
    bad += [f'未知字段 {k}' for k in t if k not in kinds]
    if bad:
        return bad
    if stem != t['id']:
        bad.append(f'文件名应为 {t["id"]}.json')
    if not YEARS[0] <= t['year'] <= YEARS[1] or t['region'] not in REGIONS | {'全球'}:
        bad.append('year 或 region 不在允许范围内')
    if not t['text'] or not t['scenes'] or not t['books']:
        bad.append('text、scenes、books 都不能为空')
    if not latin(t['en']):
        bad.append('en 应为英文标题')
    seen = set()
    for x in t['books']:
        if x.get('id') not in ids:
            bad.append(f'没有编号为 {x.get("id")} 的作品')
        if x.get('id') in seen:
            bad.append(f'作品 {x.get("id")} 重复')
        seen.add(x.get('id'))
        if not 10 <= len(x.get('note', '')) <= 60:
            bad.append(f'作品 {x.get("id")} 的梗概应为 10–60 字')
    if f' {t["cover"]}:{{sun:' not in (ROOT / 'src/scenes.js').read_text(encoding='utf-8'):
        bad.append(f'src/scenes.js 里没有插画 {t["cover"]}')
    for s in t['scenes']:
        if not all(s.get(k) for k in ('title', 'text', 'source')) or not str(s.get('url', '')).startswith('https://'):
            bad.append(f'风貌“{s.get("title")}”需要标题、正文、资料名和 https 链接')
    return bad


def check_book(b, stem, places, sources, aliases, spots):
    bad = [f'{k} 缺失或类型不对' for k, t in TYPES.items() if type(b.get(k)) is not t]
    bad += [f'未知字段 {k}' for k in b if k not in TYPES and k not in OPTIONAL]
    if bad:
        return bad
    if stem != f'{b["id"]:03}':
        bad.append(f'文件名应为 {b["id"]:03}.json')
    if not b['title'].strip() or not b['author'].strip():
        bad.append('书名和作家不能为空')
    if b['continent'] not in CONTINENTS or b['region'] not in REGIONS:
        bad.append('continent 或 region 不在允许范围内')
    if not YEARS[0] <= b['year'] <= YEARS[1]:
        bad.append(f'年份应在 {YEARS[0]}–{YEARS[1]}；要放宽请同时改 src/main.jsx 的滑块')
    if not 25 <= len(b['intro']) <= 90:
        bad.append(f'简介应为 25–90 字，现为 {len(b["intro"])} 字')
    if not b['tags'] or not b['scenes']:
        bad.append('至少需要一个标签和一个场景')
    if 'detective' in b and b['detective'] not in aliases.get('detectives', {}):
        bad.append(f'aliases.json 里没有侦探“{b["detective"]}”')
    if 'en' in b and (not latin(b['en']) or b['en'] == b['title']):
        bad.append('en 应为与 title 不同的英文书名')
    seen = set()
    for s in b['scenes']:
        key = (s.get('place'), s.get('source'))
        if key in seen:
            bad.append(f'场景重复：{key}')
        seen.add(key)
        if s.get('place') not in places:
            bad.append(f'places.json 里没有 {s.get("place")}')
        if s.get('grade') not in GRADES:
            bad.append(f'来源等级 {s.get("grade")} 不在允许范围内')
        if 'spot' in s and spots.get(s['spot'], {}).get('city') != s.get('place'):
            bad.append(f'spots.json 里没有 {s["spot"]}，或不在这座城市')
        if not s.get('role'):
            bad.append('场景缺少 role')
    for s in b['scenes'] + b.get('editions', []):
        if s.get('source') not in sources:
            bad.append(f'sources.json 里没有 {s.get("source")}')
    return bad


def write_json(path, value, **kw):
    path.write_text(json.dumps(value, ensure_ascii=False, **kw) + '\n', encoding='utf-8', newline='\n')


def write_csv(path, head, rows):
    with path.open('w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f)
        w.writerow(head)
        w.writerows(rows)


def build(books, places, sources, topics):
    OUT.mkdir(exist_ok=True)
    web, points, evidence = [], [], []
    for b in books:
        scenes, seen = [], set()
        for s in b['scenes']:
            p, url = places[s['place']], sources[s['source']]['url']
            scenes.append({'place': p['name'], **({'en': p['en']} if p.get('en') else {}), 'kind': p['kind'], 'lng': p['lng'], 'lat': p['lat'],
                           'role': s['role'], 'grade': s['grade'], 'url': url, 'geo': p['geo'], **({'spot': s['spot']} if 'spot' in s else {})})
            evidence.append([b['id'], b['title'], b['author'], b['year'], b['continent'], b['country'], p['name'], p['kind'],
                             s['role'], s['grade'], s['locator'], url, p['lng'], p['lat'], p['geo'], b['meta']['batch']])
            if p['lng'] is not None and s['grade'] in MAPPED and s['place'] not in seen:
                seen.add(s['place'])
                points.append({'type': 'Feature', 'properties': {
                    'id': b['id'], 'title': b['title'], 'author': b['author'], 'name': p['name'], 'grade': s['grade'],
                    'role': s['role'], 'url': url, 'locator': s['locator'], 'geo_url': p['geo'], 'continent': b['continent'],
                    'country': b['country'], 'batch': b['meta']['batch'], 'kind': p['kind']},
                    'geometry': {'type': 'Point', 'coordinates': [p['lng'], p['lat']]}})
        web.append({k: v for k, v in b.items() if k not in ('scenes', 'editions', 'meta')} | {'scenes': scenes})
    mapped = {f['properties']['id'] for f in points}
    write_json(ROOT / 'src/books.json', web, separators=(',', ':'))
    write_json(ROOT / 'src/topics.json', topics, separators=(',', ':'))
    write_json(ROOT / 'src/english.json', ENGLISH, separators=(',', ':'))
    write_json(OUT / '七洲地图.geojson', {'type': 'FeatureCollection', 'features': points})
    write_csv(OUT / '全部书目.csv', ['编号', '作品', '英文书名', '作家', '参考年', '大洲', '国家或地区', '批次', '场景', '进入主图', '简介'],
              [[b['id'], b['title'], b.get('en', ''), b['author'], b['year'], b['continent'], b['country'], b['meta']['batch'],
                ' / '.join(dict.fromkeys(places[s['place']]['name'] for s in b['scenes'])),
                '是' if b['id'] in mapped else '否', b['intro']] for b in books])
    write_csv(OUT / '作品与证据.csv', ['编号', '作品', '作家', '参考年', '大洲', '国家或地区', '场景', '定位方式', '说明', '来源等级',
                                  '证据定位', '来源', '经度', '纬度', '坐标出处', '批次'], evidence)
    write_db(OUT / 'atlas.sqlite', books, places, sources)
    print(f'✓ {len(books)} 部作品，{len(mapped)} 部上图，{len({f["properties"]["name"] for f in points})} 个地点，{len(points)} 条地图记录')


def write_db(path, books, places, sources):
    path.unlink(missing_ok=True)
    db = sqlite3.connect(path)
    db.execute('PRAGMA foreign_keys=ON')
    db.executescript('''
      CREATE TABLE works(id INTEGER PRIMARY KEY, title TEXT NOT NULL UNIQUE, author TEXT NOT NULL, year INTEGER NOT NULL,
        region TEXT NOT NULL, continent TEXT NOT NULL, country TEXT NOT NULL, tags TEXT NOT NULL, intro TEXT NOT NULL,
        keys TEXT NOT NULL, detective TEXT, batch TEXT, review TEXT, hint TEXT, wikidata TEXT, openlibrary TEXT, en TEXT);
      CREATE TABLE places(id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, lng REAL, lat REAL, geo TEXT);
      CREATE TABLE sources(id TEXT PRIMARY KEY, url TEXT NOT NULL, status INTEGER, sha256 TEXT, observed TEXT);
      CREATE TABLE evidence(work INTEGER NOT NULL REFERENCES works, place TEXT NOT NULL REFERENCES places,
        source TEXT NOT NULL REFERENCES sources, role TEXT NOT NULL, grade TEXT NOT NULL, locator TEXT,
        PRIMARY KEY(work, place, source));
      CREATE TABLE editions(work INTEGER NOT NULL REFERENCES works, source TEXT NOT NULL REFERENCES sources, isbn TEXT, note TEXT);
      CREATE VIEW atlas_points AS SELECT w.id, w.title, w.author, w.continent, w.country, p.name, p.kind, p.lng, p.lat,
        e.grade, e.role, e.locator, s.url, p.geo FROM evidence e JOIN works w ON w.id=e.work JOIN places p ON p.id=e.place
        JOIN sources s ON s.id=e.source WHERE p.lng IS NOT NULL AND e.grade IN ('原著','出版方');
    ''')
    meta = ('batch', 'review', 'hint', 'wikidata', 'openlibrary')
    db.executemany(f'INSERT INTO works VALUES({",".join("?" * 17)})', [
        (b['id'], b['title'], b['author'], b['year'], b['region'], b['continent'], b['country'], ' '.join(b['tags']),
         b['intro'], b['keys'], b.get('detective'), *(b['meta'].get(k, '') for k in meta), b.get('en')) for b in books])
    db.executemany('INSERT INTO places VALUES(?,?,?,?,?,?)', [(k, p['name'], p['kind'], p['lng'], p['lat'], p['geo']) for k, p in places.items()])
    db.executemany('INSERT INTO sources VALUES(?,?,?,?,?)', [(k, s['url'], s.get('status'), s.get('sha256'), s.get('observed')) for k, s in sources.items()])
    db.executemany('INSERT INTO evidence VALUES(?,?,?,?,?,?)', [(b['id'], s['place'], s['source'], s['role'], s['grade'], s['locator']) for b in books for s in b['scenes']])
    db.executemany('INSERT INTO editions VALUES(?,?,?,?)', [(b['id'], e['source'], e['isbn'], e['note']) for b in books for e in b.get('editions', [])])
    db.commit()
    db.close()


if __name__ == '__main__':
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding='utf-8')
    if sys.argv[1:] not in (['check'], ['build']):
        sys.exit(__doc__)
    data = load()
    if sys.argv[1] == 'build':
        build(*data)
    else:
        print(f'✓ {len(data[0])} 部作品校验通过')
