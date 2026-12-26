# 推理小说地图 · Detective Fiction Atlas

**中文** | [English](README.en.md)

按故事发生地在世界地图上浏览推理小说。单页网站，可离线打开；使用 React、Vite 和 Canvas，没有后端。

**在线使用：<https://croissantkeeper.github.io/detective-fiction-atlas/>**

[![亚洲地图：各地圆点、侦探小剪影和《新参者》的卡片](docs/asia-zh.webp)](https://croissantkeeper.github.io/detective-fiction-atlas/)

## 能做什么

**牵红线**：选一位作家或侦探，把故事发生地就近连起来，不表示先后。

![福尔摩斯的故事发生地用红线连起](docs/thread-zh.webp)

**进街区**：伦敦、东京、巴黎、上海有街区图，只标原文或出版方写明街区的作品。

![伦敦街区图](docs/london-zh.webp)

**换年代**：拖动底部的河，国名、铁路、航线跟着年代变，也有夜间模式。

![夜间的亚洲，年代调到 1935 年](docs/night-zh.webp)

另外还能按风格、套路、舞台筛选，看专题和侦探档案，在“我的书房”记想读、已读和笔记。手机上也能用：

<img src="docs/phone-zh.webp" width="240" alt="手机上的欧洲地图">

## 获取成品

每次推送后，GitHub Actions 会校验数据、构建并测试；main 分支通过后自动发布到上面的网址。需要离线版或数据文件时，在 Actions 里打开最近一次成功的运行，下载 `detective-fiction-atlas`：

- `dist/index.html`：直接打开即可浏览
- `exports/`：`atlas.sqlite`、`全部书目.csv`、`作品与证据.csv`、`七洲地图.geojson`

## 数据

`data/` 是唯一数据源。其余数据文件都由脚本生成，不提交，也不要手改。

```mermaid
flowchart LR
  A["data/<br>一部作品一个文件，<br>另有地点与出处"] --> B{"data.py check<br>查引用、出处、译文"}
  B -->|通过| C["npm run build"]
  C --> D["dist/index.html<br>整个网站一个文件"]
  C --> E["exports/<br>SQLite、CSV、GeoJSON"]
  D --> F["浏览器测试<br>电脑、平板、手机"]
  F -->|main 分支| G["GitHub Pages"]
```

| 位置 | 内容 |
|---|---|
| `data/books/编号.json` | 一部作品一个文件：书目、简介、场景与证据 |
| `data/places.json` | 地点与坐标，被场景引用 |
| `data/sources.json` | 出处链接与抓取记录，被场景引用 |
| `data/aliases.json` | 作家和侦探的检索别名 |
| `data/names.json` | 作家的西文名，显示在中文名旁，也用于英文版 |
| `data/detectives.json` | 侦探的西文名；有小剪影的另写据点、外形说明与出处 |
| `data/spots.json` | 城市街区图上的街区、坐标与出处，被场景的 `spot` 引用 |
| `data/english/` | 英文版的简介、暂译书名、地点说明、标签和专题 |
| `data/topics/名称.json` | 专题：导语、时代与风貌、书单，每次发布可添新 |
| `data/research/` | 候选作品、核对记录等工作资料，不进入网页 |

来源等级分为原著、出版方、目录、二手。只有前两种且有坐标的场景默认上图，其余可在筛选中开启。

### 新增一部作品

1. 在 `data/places.json` 和 `data/sources.json` 补上要引用的地点和出处。
2. 复制一个相近的 `data/books/*.json`，编号取现有最大值加一，文件名与编号一致。
3. 运行 `python scripts/data.py check`。

网站有中英两版，新作品要在 `data/english/` 补上英文简介、地点说明和新标签，校验会提示缺哪些。

外国作品的 `title` 用中文名，另在 `en` 填通行的英文书名。标题字体在构建时按书名自动裁剪，不用另外处理。

校验会拦下重复编号或书名、无效引用、无人使用的地点或出处、缺坐标出处、简介过短或过长等问题。

## 本地开发

需要 Node 22.12+ 和 Python 3.9+。

```sh
npm ci
npm run dev
npm run build
pip install fonttools playwright && playwright install chromium && python tests/e2e.py
```

## 说明

- 地点通常标在城市或附近城镇，不是精确街址。南极航迹是小说中的虚构船位。
- 年份可能取自连载或不同语言版本。
- 想读、已读和笔记自动存在浏览器本地，下次打开还在。换设备或清理浏览器前，可在“我的书房”导出备份，或复制书房链接（不含笔记）。
- 底图、海深、山影、城区与山脉、沙漠等地貌取自 Natural Earth（公有领域）；城市的建城年份参考 Wikidata（CC0），改过名的城市按年代写旧名，年份为约数；年代地图的国名与线路为示意，不含历史疆界；坐标来自 Wikidata 和 GeoNames（CC BY 4.0），选取城市点并翻译。
- 伦敦、东京、巴黎、上海街区图的街道、铁路、水面和绿地来自 © [OpenStreetMap](https://www.openstreetmap.org/copyright) 贡献者，按 ODbL 1.0 提供；精简后的 `src/cities.json` 同样以 ODbL 1.0 共享。
- 标题字体由 Noto Serif SC（SIL OFL 1.1）裁剪而来，许可见 `fonts/OFL.txt`。
- 公开上线前，需另行核对版权和地图合规要求。
