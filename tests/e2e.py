"""用 Playwright 检查构建好的 dist/。先运行 npm run build。预期数量从 src/books.json 推算。"""
import functools
import http.server
import json
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
BOOKS = json.loads((ROOT / 'src/books.json').read_text(encoding='utf-8'))
TOPICS = json.loads((ROOT / 'src/topics.json').read_text(encoding='utf-8'))
CONTINENTS = ['', '亚洲', '欧洲', '非洲', '北美洲', '南美洲', '大洋洲', '南极洲']


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def mapped(b):
    return any(s['lng'] is not None and s['grade'] in ('原著', '出版方') for s in b['scenes'])


def check_continents(t):
    for name in CONTINENTS:
        rows = [b for b in BOOKS if not name or b['continent'] == name]
        t.locator('.continents select').select_option(name)
        t.wait_for_timeout(200)
        credit = t.locator('.credit button')
        assert f'{len(rows)} 部' in credit.first.inner_text(), name
        assert f'{sum(map(mapped, rows))} 部' in credit.last.inner_text(), name
        for i in range(t.locator('.pin').count()):
            # 每个圆点都看得见，点开后的书数与圆点数字一致
            t.locator('.continents select').select_option(name)
            t.locator('.zoom button').last.click()
            t.wait_for_timeout(80)
            pin = t.locator('.pin').nth(i)
            label = pin.get_attribute('aria-label')
            pin.locator('span').click()
            meta = t.locator('aside .meta').inner_text()
            assert label.split(' · ')[-1] in meta, (name, label, meta)


def check_search(t):
    t.locator('.search').click()
    detectives = lambda name: sum(b.get('detective') == name for b in BOOKS)
    cases = {'波洛': detectives('波洛'), 'Poirot': detectives('波洛'), '马普尔': detectives('马普尔小姐'),
             '柯南道尔': sum('柯南' in b['author'] for b in BOOKS), '不存在的书': 0,
             'Orient Express': 1, 'Gaston Leroux': 1}
    for query, least in cases.items():
        t.locator('.field').fill(query)
        t.wait_for_timeout(80)
        count = t.locator('.result').count()
        assert count == 0 if least == 0 else count >= least, (query, count, least)
    # 各地作品配不同的插图
    t.locator('.field').fill('黑色故事集')
    t.wait_for_timeout(80)
    kinds = t.locator('.result .art').evaluate_all('a => new Set(a.map(x => x.dataset.scene)).size')
    assert kinds >= 10, kinds
    t.locator('.field').fill('数学老师')
    t.locator('.result').first.click()
    assert '嫌疑人X' in t.locator('section h1').inner_text()
    t.keyboard.press('Escape')
    t.keyboard.press('Escape')


def check_english(t):
    # 外国作品带英文书名和作者名；标题字体已打进网页；手机上卡片不显示作者英文
    t.locator('.search').click()
    t.locator('.field').fill('Orient Express')
    row = t.locator('.result', has_text='东方快车谋杀案')
    assert row.locator('.en').inner_text() == 'Murder on the Orient Express'
    row.click()
    assert t.locator('section h1 .en').inner_text() == 'Murder on the Orient Express'
    assert 'Agatha Christie' in t.locator('section').inner_text()
    t.keyboard.press('Escape')
    t.locator('.field').fill('')
    assert t.locator('.chips button', has_text='密室').first.locator('.en').inner_text() == 'Locked Room'
    t.keyboard.press('Escape')
    assert t.evaluate("document.fonts.load('600 20px Title', '推理').then(f => f.length === 1 && f[0].status === 'loaded')")
    assert t.locator('nav .en').count() == 5


def choose_language(t, name='中文'):
    # 第一次打开先选语言
    t.locator('.language button', has_text=name).click()
    t.locator('.language').wait_for(state='detached')


def check_city(t):
    # 从伦敦作品的卡片进街区图：圆点与“只写到城市”的作品加起来对得上，能选、能退
    t.locator('.logo').click()
    t.locator('.street').click()
    pins = t.locator('.town .pin')
    pins.first.wait_for()
    assert 'openstreetmap.org/copyright' in t.locator('.osm').get_attribute('href')
    rows = [b for b in BOOKS if any(s['place'] == '伦敦' and s['grade'] in ('原著', '出版方') for s in b['scenes'])]
    vague = [b for b in rows if not any(s.get('spot') for s in b['scenes'] if s['place'] == '伦敦' and s['grade'] in ('原著', '出版方'))]
    assert f'{len(rows)} 部' in t.locator('.credit button').last.inner_text()
    rest = t.locator('.leave button').last
    assert f'另有 {len(vague)} 部' in rest.inner_text()
    marked = sum(int(x) for x in t.locator('.town .pin > span').all_inner_texts())
    assert marked >= len(rows) - len(vague), marked
    t.locator('.town .chosen > span').click()
    assert t.locator('.town .chosen > span').inner_text() + ' 部' in t.locator('aside .meta').inner_text()
    rest.click()
    assert f'{len(vague)} 部' in t.locator('aside .meta').inner_text()
    t.locator('.leave button').first.click()
    assert t.locator('.town').count() == 0 and pins.count() == 0
    # 全景不放入口；放大到日本后，圆点旁有东京的入口
    t.locator('.logo').click()
    assert t.locator('.door').count() == 0
    t.locator('.tools button', has_text='日本').click()
    t.locator('.door').click()
    t.locator('.town .era', has_text='东京').wait_for()
    t.locator('.leave button').first.click()
    t.locator('.logo').click()


def check_translation(browser, base, width, height):
    # 英文版：选 English 后全是英文，刷新仍是英文，可以换回中文
    t = browser.new_context(viewport={'width': width, 'height': height}, reduced_motion='reduce').new_page()
    t.set_default_timeout(8000)
    t.goto(base)
    t.locator('.language button', has_text='English').click()
    t.locator('.welcome .primary', has_text='Start exploring').click()
    t.locator('.welcome').wait_for(state='detached')
    chinese = r'''() => {
        const w = document.createTreeWalker(document.getElementById('root'), NodeFilter.SHOW_TEXT), out = []
        while (w.nextNode()) if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(w.currentNode.data) && !w.currentNode.parentElement.closest('.lang,[lang=zh-CN]')) out.push(w.currentNode.data)
        return out.slice(0, 9)}'''

    def clean(where):
        left = t.evaluate(chinese)
        assert not left, (where, left)

    clean('首页')
    t.locator('.search').click()
    while t.locator('.more').count():
        t.locator('.more').click()
    assert t.locator('.result').count() == len(BOOKS)
    clean('书库')
    t.locator('.field').fill('Baker Street')
    t.locator('.result').first.click()
    t.locator('section h1').wait_for()
    clean('档案')
    t.keyboard.press('Escape')
    t.keyboard.press('Escape')
    t.locator('.credit button').last.click()
    clean('地图说明')
    t.keyboard.press('Escape')
    t.locator('.trace').click()
    clean('红线')
    t.locator('.scope').click()
    t.locator('.sleuth').first.click() if t.locator('.sleuth').count() else None
    clean('侦探')
    t.keyboard.press('Escape')
    assert t.evaluate('document.body.scrollWidth') <= width
    t.reload()
    t.locator('aside h1').wait_for()
    assert t.title() == 'Detective Fiction Atlas' and t.locator('.language').count() == 0
    t.locator('.lang').click()
    t.locator('.logo', has_text='推理小说地图').wait_for()
    t.context.close()


def check_welcome(t):
    # 第一次打开弹出功能简介，关掉后刷新不再弹；说明里可以重新打开
    choose_language(t)
    intro = t.locator('.welcome')
    intro.locator('.primary').click()
    intro.wait_for(state='detached')
    t.reload()
    t.locator('aside h1').wait_for()
    assert intro.count() == 0
    t.locator('.credit button').last.click()
    t.locator('button', has_text='再看一次功能简介').click()
    intro.wait_for()
    t.keyboard.press('/')
    assert t.locator('.field').count() == 0
    t.keyboard.press('Escape')
    intro.wait_for(state='detached')


def check_labels(t):
    # 放大后才标海名和城市；改过名的城市按年代写；名字互不重叠
    t.locator('.logo').click()
    assert t.locator('.geo.city').count() == 0
    t.locator('.tools button', has_text='欧洲').click()
    for _ in range(2):
        t.locator('.zoom button').first.click()
    t.wait_for_timeout(200)
    # 手机屏幕窄，圆点占去大半，放得下的城市名少
    least = 3 if t.viewport_size['width'] > 760 else 1
    assert t.locator('.geo.sea').count() and t.locator('.geo.city').count() >= least
    assert t.locator('.geo.sea i').count()
    hits = t.evaluate('''() => {
        const r = [...document.querySelectorAll('.geo')].map(e => Object.assign(e.getBoundingClientRect(), {name: e.textContent}))
        return r.flatMap((a, i) => r.slice(i + 1).filter(b => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 6 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 6).map(b => a.name + ' × ' + b.name))}''')
    assert not hits, hits
    names = json.loads((ROOT / 'src/gazetteer.json').read_text(encoding='utf-8'))
    for c in names['cities']:
        assert len(c) == 6 or c[5] <= c[6], c
    t.locator('.logo').click()


def total(t):
    return int(t.locator('section p', has_text='部作品').first.inner_text().split(' ')[0])


def check_filters(t):
    # 按风格、套路筛选：数字对得上，条件叠加后变少，还能带到地图上
    t.locator('.logo').click()
    t.locator('.search').click()
    everything = total(t)
    chip = t.locator('.chips button', has_text='暴风雪山庄')
    expected = int(chip.locator('small').inner_text())
    assert expected == sum('暴风雪山庄' in b['tags'] for b in BOOKS) >= 10
    chip.click()
    assert total(t) == expected < everything
    t.locator('details', has_text='年代').last.locator('summary').click()
    era = t.locator('.chips button', has_text='1990–2009')
    both = int(era.locator('small').inner_text())
    era.click()
    assert total(t) == both < expected
    t.locator('.sort button', has_text='在地图上看').click()
    assert '暴风雪山庄' in t.locator('.scope').inner_text()
    t.locator('.scope').click()
    assert t.locator('.scope').count() == 0


def open_tab(t, name):
    if t.locator('nav').is_visible():
        t.locator('nav button', has_text=name).click()
    else:
        t.locator('header .mobile').click()
        t.locator('.result', has_text=name).click()


def check_sleuths(t):
    # 地图上的小剪影不压圆点；点开列出登场作品；红线连起地点，关掉后复原
    people = json.loads((ROOT / 'data/detectives.json').read_text(encoding='utf-8'))
    t.locator('.logo').click()
    t.locator('.tools button', has_text='中国').click()
    assert t.locator('.sleuth').count()
    hits = t.evaluate('''() => {
        const box = q => [...document.querySelectorAll(q)].map(e => e.getBoundingClientRect())
        return box('.sleuth').flatMap(a => box('.pin > span').filter(b => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2)).length}''')
    assert not hits, hits
    first = t.locator('.sleuth').first
    name = first.get_attribute('data-name')
    first.click()
    assert name in t.locator('.dossier h1').inner_text()
    assert f"· {sum(b.get('detective') == name for b in BOOKS)}" in t.locator('section h3').last.inner_text()
    t.keyboard.press('Escape')
    open_tab(t, '作家档案')
    assert t.locator('.lineup button').count() == sum('figure' in d for d in people.values())
    t.locator('.lineup button', has_text='福尔摩斯').click()
    t.locator('section .primary').click()
    cases = [b for b in BOOKS if b.get('detective') == '夏洛克·福尔摩斯']
    assert f'{sum(map(mapped, cases))} 部' in t.locator('.credit button').last.inner_text()
    assert t.locator('.thread').count() == t.locator('.pin').count() - 1 > 2
    assert '福尔摩斯' in t.locator('.scope').inner_text()
    t.locator('.scope').click()
    assert t.locator('.thread, .scope').count() == 0
    # 卡片上的按钮也能牵线；只写到一处的侦探没有红线
    t.locator('.trace').click()
    assert t.locator('.thread').count()
    t.locator('.logo').click()
    assert t.locator('.thread').count() == 0


def check_topics(t):
    for topic in TOPICS:
        open_tab(t, '专题')
        assert t.locator('.topic').count() == len(TOPICS)
        t.locator('.topic', has_text=topic['title']).click()
        assert t.locator('section .result').count() == len(topic['books'])
        assert t.locator('.era-note a').count() == len(topic['scenes'])
        t.locator('section .primary').click()
        assert topic['title'] in t.locator('.scope').inner_text()
        listed = [b for b in BOOKS if b['id'] in {x['id'] for x in topic['books']}]
        assert f'{sum(map(mapped, listed))} 部' in t.locator('.credit button').last.inner_text()
        assert t.locator('.pin').count()
        t.locator('.scope').click()


def check_backup(t, base):
    # 备份导出后，在全新的浏览器里能导回来；书房链接也能带走标记，笔记留在原处
    t.locator('aside .primary').click()
    t.locator('.note textarea').fill('笔记/一')
    t.keyboard.press('Escape')
    open_tab(t, '我的书房')
    with t.expect_download() as info:
        t.locator('button', has_text='导出备份').click()
    saved = info.value.path()
    books = json.loads(Path(saved).read_text(encoding='utf-8'))['books']
    assert [v.get('note') for v in books.values()] == ['笔记/一'], books
    key = next(iter(books))
    other = t.context.browser.new_context(viewport={'width': 1400, 'height': 900}, reduced_motion='reduce').new_page()
    other.goto(base)
    choose_language(other)
    other.locator('.welcome .primary').click()
    other.locator('.welcome').wait_for(state='detached')
    open_tab(other, '我的书房')
    pick = other.locator('.file input')
    pick.set_input_files({'name': 'a.json', 'mimeType': 'application/json', 'buffer': b'{"999999":{"want":true},"x":1}'})
    other.locator('[role=status]', has_text='没有找到').wait_for()
    pick.set_input_files({'name': 'b.json', 'mimeType': 'application/json', 'buffer': Path(saved).read_bytes()})
    other.locator('section .result').wait_for()
    assert other.evaluate('localStorage.mystery') == t.evaluate('localStorage.mystery')
    third = t.context.browser.new_context(viewport={'width': 1400, 'height': 900}, reduced_motion='reduce').new_page()
    code = ''
    n = int(key)
    while n:
        n, d = divmod(n, 36)
        code = '0123456789abcdefghijklmnopqrstuvwxyz'[d] + code
    third.goto(f'{base}#shelf={code}~')
    choose_language(third)
    third.locator('.toast .primary').click()
    assert third.locator('section .result').count() == 1
    assert json.loads(third.evaluate('localStorage.mystery')) == {key: {'want': True}}
    assert '#' not in third.url
    other.context.close()
    third.context.close()
    t.keyboard.press('Escape')


def check_shelf(t):
    t.locator('.logo').click()
    t.locator('.ribbon').click()
    t.reload()
    t.locator('nav button').last.click()
    assert t.locator('.result').count() == 1
    assert '浏览器' in t.locator('section').inner_text()
    t.keyboard.press('Escape')
    t.locator('.slider input').press('Home')
    t.locator('.slider input').press('End')
    slider = t.locator('.slider')
    assert abs(slider.locator('div').bounding_box()['width'] - slider.bounding_box()['width']) < 2
    t.locator('.dice').click()
    # 同一地点有多部作品时，卡片写的是这一部自己的场景
    for _ in range(12):
        t.locator('.meta button[title=下一案]').click()
        b = next(b for b in BOOKS if b['id'] == int(t.locator('aside .meta span').first.inner_text().split()[-1]))
        shown = t.locator('.place').inner_text()
        assert any(s['role'].removesuffix('所在城市') in shown for s in b['scenes']), (b['title'], shown)


def check_eras(t):
    t.locator('.logo').click()
    seen = set()
    for key, era in [('Home', '1820'), ('End', '1990')]:
        t.locator('.slider input').press(key)
        t.locator(f'.atlas[data-era="{era}"]').wait_for()
        assert t.locator('.era').inner_text()
        seen.add(t.evaluate("document.querySelector('.atlas canvas').toDataURL()"))
    assert len(seen) == 2
    label = t.locator('.slider small', has_text='1900')
    label.click()
    t.locator('.atlas[data-era="1900"]').wait_for()
    t.locator('.slider input').press('End')


def check_life(t):
    # 地图动效：减少动态效果时静止，打开后会动，目录里可以关掉，刷新后仍是关的
    frame = "document.querySelector('.life').toDataURL()"
    t.locator('.logo').click()
    # 亚洲有好几条铁路，画面里总有火车；欧洲如今只剩洲际航线，飞机常在画外
    t.locator('.continents select').select_option('亚洲')
    t.wait_for_timeout(200)
    still = t.evaluate(frame)
    t.wait_for_timeout(500)
    assert t.evaluate(frame) == still
    t.emulate_media(reduced_motion='no-preference')
    t.reload()
    t.locator('aside h1').wait_for()
    t.wait_for_timeout(1200)
    before = t.evaluate(frame)
    t.wait_for_timeout(800)
    assert t.evaluate(frame) != before
    t.locator('.credit button').last.click()
    t.locator('.result', has_text='地图动效').click()
    assert '已关' in t.locator('.result', has_text='地图动效').inner_text()
    t.keyboard.press('Escape')
    t.wait_for_timeout(500)
    before = t.evaluate(frame)
    t.wait_for_timeout(500)
    assert t.evaluate(frame) == before
    t.reload()
    t.locator('aside h1').wait_for()
    t.locator('.credit button').last.click()
    row = t.locator('.result', has_text='地图动效')
    assert '已关' in row.inner_text()
    row.click()
    assert '已开' in row.inner_text()
    t.keyboard.press('Escape')
    t.emulate_media(reduced_motion='reduce')


def check_motion(t):
    # 其余检查都关掉动画；这里打开，确认转场走完后不留残影，返回列表停在原处
    t.emulate_media(reduced_motion='no-preference')
    t.locator('.logo').click()
    for _ in range(3):
        t.locator('.meta button[title=下一案]').click()
    assert t.evaluate('document.getAnimations().length')
    t.locator('.zoom button').last.click()
    t.locator('.search').click()
    t.locator('section').evaluate('s => s.scrollTop = 1500')
    t.wait_for_timeout(400)
    was = t.locator('section').evaluate('s => s.scrollTop')
    t.evaluate("[...document.querySelectorAll('.result')].find(r => r.getBoundingClientRect().top > 200).click()")
    t.locator('section h1').wait_for()
    assert t.locator('section').evaluate('s => s.scrollTop') == 0
    t.keyboard.press('Escape')
    t.wait_for_timeout(400)
    assert abs(t.locator('section').evaluate('s => s.scrollTop') - was) < 2
    t.keyboard.press('Escape')
    t.wait_for_timeout(900)
    assert t.locator('.shade, .shot').count() == 0
    # 进出街区图隔一阵雾，雾里新地图已经可用，散后不留残影
    t.locator('.logo').click()
    t.wait_for_timeout(900)
    t.locator('.street').click()
    assert t.locator('.mist').count() == 1
    t.locator('.leave button').first.click()
    assert t.locator('.mist').count() == 1
    t.wait_for_timeout(2200)
    assert t.locator('.mist, .town').count() == 0
    t.emulate_media(reduced_motion='reduce')


def main():
    handler = functools.partial(Quiet, directory=str(ROOT / 'dist'))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for width, height in [(1400, 900), (1024, 768), (390, 844)]:
            t = browser.new_context(viewport={'width': width, 'height': height}, reduced_motion='reduce').new_page()
            t.set_default_timeout(5000)
            errors = []
            t.on('pageerror', lambda e: errors.append(str(e)))
            t.goto(f'http://127.0.0.1:{server.server_port}/')
            t.locator('aside h1').wait_for()
            check_welcome(t)
            check_labels(t)
            check_city(t)
            check_continents(t)
            check_search(t)
            check_english(t)
            check_filters(t)
            check_sleuths(t)
            check_topics(t)
            if width > 760:
                check_shelf(t)
                t.locator('.logo').click()
                check_backup(t, f'http://127.0.0.1:{server.server_port}/')
            check_eras(t)
            check_translation(browser, f'http://127.0.0.1:{server.server_port}/', width, height)
            check_life(t)
            check_motion(t)
            assert t.evaluate('document.body.scrollWidth') <= width
            assert not errors, errors
            print(f'✓ {width}×{height}')
        browser.close()


if __name__ == '__main__':
    main()
