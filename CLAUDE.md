# 推理小说地图

项目说明和数据结构见 README.md。

## 约定

- 只改 `data/` 里的数据。`src/books.json`、`exports/`、`dist/` 是生成物，不手改、不提交。
- 改完数据运行 `python3 scripts/data.py check`；改完界面运行 `npm run build`。CI 会再跑浏览器测试 `tests/e2e.py`。
- 在分支上改并开 PR，CI 通过后再合并到 main。
- 调整 `data.py` 的校验规则要有理由，不要为了让数据通过而放宽。

## 数据

- 地点和情节必须有出处，不凭记忆补。查不到就把坐标留空，等级如实写“二手”或“目录”。
- 只有“原著”“出版方”等级默认上图。
- 出版方在书店页面提供的简介（如 Apple Books）按“出版方”记，出处填书店页面网址。简介没写到城市的，只记场景名，不补坐标。
- 简介写两句左右，约 45–60 字，交代处境和悬念，不透露凶手、手法或结局。自己概括，不照抄出版方文案。
- `keys` 只放检索词，不显示在有简介的卡片上。作家译名和侦探别名写进 `data/aliases.json`。

## 界面

- `src/main.jsx` 是页面与状态，`src/Map.jsx` 是地图，`src/search.js` 是检索，`src/scenes.js` 是各地插图，`src/Art.jsx` 按地点、国家、大洲依次选图。新增国家或特色城市时，在 `Art.jsx` 里指定用哪一张。
- 年代滑块范围 1820–2025 写在 `src/main.jsx`，与 `scripts/data.py` 的 `YEARS` 要一起改。
- `Map.jsx` 的 `presets` 决定各区域的视图范围。新增偏远地点后，要确认圆点仍在画面内。
