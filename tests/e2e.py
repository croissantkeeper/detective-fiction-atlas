"""用 Playwright 检查构建好的 dist/。先运行 npm run build。预期数量从 src/books.json 推算。"""
import functools
import http.server
import json
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
BOOKS = json.loads((ROOT / 'src/books.json').read_text(encoding='utf-8'))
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
             '柯南道尔': sum('柯南' in b['author'] for b in BOOKS), '不存在的书': 0}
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


def check_shelf(t):
    t.locator('.logo').click()
    t.locator('.ribbon').click()
    t.reload()
    t.locator('nav button').last.click()
    assert t.locator('.result').count() == 1
    t.keyboard.press('Escape')
    t.locator('.slider input').press('Home')
    t.locator('.slider input').press('End')
    slider = t.locator('.slider')
    assert abs(slider.locator('div').bounding_box()['width'] - slider.bounding_box()['width']) < 2
    t.locator('.dice').click()
    assert t.locator('article h1').inner_text()


def check_eras(t):
    t.locator('.logo').click()
    seen = set()
    for key, era in [('Home', '1820'), ('End', '1990')]:
        t.locator('.slider input').press(key)
        t.locator(f'.atlas[data-era="{era}"]').wait_for()
        assert t.locator('.era').inner_text()
        seen.add(t.evaluate("document.querySelector('.atlas canvas').toDataURL()"))
    assert len(seen) == 2
    label = t.locator('.slider small', has_text='1930')
    label.click()
    t.locator('.atlas[data-era="1930"]').wait_for()
    t.locator('.slider input').press('End')


def main():
    handler = functools.partial(Quiet, directory=str(ROOT / 'dist'))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for width, height in [(1400, 900), (1024, 768), (390, 844)]:
            t = browser.new_context(viewport={'width': width, 'height': height}).new_page()
            t.set_default_timeout(5000)
            errors = []
            t.on('pageerror', lambda e: errors.append(str(e)))
            t.goto(f'http://127.0.0.1:{server.server_port}/')
            t.locator('aside h1').wait_for()
            check_continents(t)
            check_search(t)
            if width > 760:
                check_shelf(t)
            check_eras(t)
            assert t.evaluate('document.body.scrollWidth') <= width
            assert not errors, errors
            print(f'✓ {width}×{height}')
        browser.close()


if __name__ == '__main__':
    main()
