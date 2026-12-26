#!/usr/bin/env python3
"""给标题裁一份衬线字体，只留网页用得到的字。

  python scripts/font.py              从 fonts/TitleSerif-600.woff 裁出 src/title.woff
  python scripts/font.py 源字体.ttf    用完整的 Noto Serif SC 可变字体重做底本，需要更多字时才用

底本含 GB2312 全部汉字，新书名一般不用重做。没装 fontTools 时直接用底本，网页会大一些。
"""
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
BASE, OUT = ROOT / 'fonts/TitleSerif-600.woff', ROOT / 'src/title.woff'


def used():
    text = ''.join(p.read_text(encoding='utf-8') for p in ROOT.glob('src/*.js*') if p.suffix != '.json')
    for b in json.loads((ROOT / 'src/books.json').read_text(encoding='utf-8')):
        text += b['title'] + b.get('en', '') + b['author'] + b['country']
    text += (ROOT / 'src/topics.json').read_text(encoding='utf-8')
    # 英文版只用得到其中的西文字母
    latin = (ROOT / 'src/english.json').read_text(encoding='utf-8') + (DATA / 'names.json').read_text(encoding='utf-8')
    text += ''.join(c for c in latin if c < '\u3000')
    text += (DATA / 'detectives.json').read_text(encoding='utf-8')
    # 地图上的海、山、河用衬线，城市用系统字体
    text += ''.join(n[2] for n in json.loads((ROOT / 'src/gazetteer.json').read_text(encoding='utf-8'))['nature'])
    return {c for c in text if c > ' '} | set(map(chr, range(32, 127)))


def cut(font, chars):
    from fontTools import subset
    o = subset.Options()
    o.layout_features = ['kern', 'liga']
    o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 7, 13, 14]
    s = subset.Subsetter(o)
    s.populate(unicodes=map(ord, chars))
    s.subset(font)
    font.flavor = 'woff'


def common():
    pairs = (bytes([a, b]) for a in range(0xA1, 0xF8) for b in range(0xA1, 0xFF))
    return {c for p in pairs for c in p.decode('gb2312', 'ignore')} | set(map(chr, range(0x20, 0x250)))


if __name__ == '__main__':
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding='utf-8')
    try:
        from fontTools.ttLib import TTFont
    except ImportError:
        shutil.copy(BASE, OUT)
        sys.exit(print('没装 fontTools，标题字体未裁剪（pip install fonttools 可缩小网页）'))
    if len(sys.argv) > 1:
        from fontTools.varLib import instancer
        font = TTFont(sys.argv[1])
        cut(font, common() | used())
        font = instancer.instantiateVariableFont(font, {'wght': 600})
        for n in list(font['name'].names):
            if n.nameID in (1, 3, 4, 6):
                font['name'].setName('AtlasTitleSerif' if n.nameID == 6 else 'Atlas Title Serif', n.nameID, n.platformID, n.platEncID, n.langID)
        font.flavor = 'woff'
        font.save(BASE)
    font, chars = TTFont(BASE), used()
    missing = {c for c in chars if '\u4e00' <= c <= '\u9fff' and ord(c) not in font.getBestCmap()}
    cut(font, chars)
    font.save(OUT)
    print(f'✓ 标题字体 {len(font.getBestCmap())} 字，{OUT.stat().st_size // 1024} KB')
    if missing:
        print('⚠ 底本缺字，会显示为系统字体，请重做底本：' + ''.join(sorted(missing)))
