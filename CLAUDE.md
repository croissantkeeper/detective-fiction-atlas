# 推理小说地图

项目说明和数据结构见 README.zh.md。仓库首页默认显示英文版 README.md，两份一起改；`docs/` 是 README 用的截图，界面大改后重拍。

## 约定

- 只改 `data/` 里的数据。`src/books.json`、`src/topics.json`、`exports/`、`dist/` 是生成物，不手改、不提交。
- 改完数据运行 `python3 scripts/data.py check`；改完界面运行 `npm run build`。CI 会再跑浏览器测试 `tests/e2e.py`。
- 在分支上改并开 PR，CI 通过后再合并到 main。
- 调整 `data.py` 的校验规则要有理由，不要为了让数据通过而放宽。

## 数据

- 地点和情节必须有出处，不凭记忆补。查不到就把坐标留空，等级如实写“二手”或“目录”。
- 只有“原著”“出版方”等级默认上图。
- 出版方在书店页面提供的简介（如 Apple Books）按“出版方”记，出处填书店页面网址。简介没写到城市的，只记场景名，不补坐标；写明了大区域（如长江三峡、戈壁）的，可用区域中心坐标，类型记“区域示意”。
- 简介写两句左右，约 45–60 字，交代处境和悬念，不透露凶手、手法或结局。自己概括，不照抄出版方文案。
- `keys` 只放检索词，不显示在有简介的卡片上。作家译名和侦探别名写进 `data/aliases.json`。

- `en` 是中文书名对应的通行英文书名，要与出处页面或版权页核对，法语、西班牙语等作品也填英译名。日本、中国作品只在有正式英译本时填，没有的在 `data/english/books.json` 写暂译 `title`，英文版会注明是暂译。书名本来就是外文的不用填。作家西文名写进 `data/names.json`。
- 韩语、俄语等作品没有中文版或中文书名拿不准的，书名用暂译，在 `meta.review` 写“中文书名暂译”，原文书名写进 `keys`。
- 首发年要与作家年表或出处核对，豆瓣页上的年份多是中译本的年份。核对不到的，在 `meta.review` 写“首发年待核”。

## 英文版

- 第一次进来先选语言（`src/Language.jsx`），选择记在 `localStorage.mysteryLang`；`?lang=en` 可直接打开英文版。换语言会重新载入网页。
- 作品、地点说明、标签、类别、国家、专题的英文在 `data/english/`，地名用 `data/places.json` 的 `en`，作家用 `data/names.json`。**加书、加标签、加专题时要一起写英文**，`data.py check` 会拦下缺译、多余和混入中文的条目。
- 英文简介约 20–45 个词，只写中文简介里有的内容，同样不剧透。人名用原著或英译本的写法，查不到就换成身份描述。
- 界面文字用 `src/lang.js` 的 `tr('中文','English')`，数据里的文字走 `src/text.js`。组件里不要直接写只有中文的界面字。
- 代码里的键（地区、标签、筛选项）始终用中文，只在显示时换成英文。

## 专题

- 一个专题一个文件：`data/topics/名称.json`，字段见现有文件，`data.py check` 会校验。要上新专题，加一个文件即可，不用改界面。
- `books` 的 `note` 是不剧透的梗概，10–60 字，只写已有简介或出处里有的内容。`scenes` 写当时当地的风貌，每条都要有资料链接。
- `year` 决定专题地图用哪个年代的底图，`cover` 填 `src/scenes.js` 里的插画名，`order` 决定先后。

## 界面

- `src/main.jsx` 是页面与状态，`src/Map.jsx` 是地图，`src/search.js` 是检索，`src/scenes.js` 是各地插图，`src/Art.jsx` 按地点、国家、大洲依次选图。新增国家或特色城市时，在 `Art.jsx` 里指定用哪一张。
- 中国作品多为虚构地点，`Art.jsx` 的 `themes` 按标签（年代、校园、海岛等）选图；香港、台湾另有各自的图。
- 日本作品按 `wa` 的题材标签和年代选图。
- `src/English.jsx` 的 `En` 显示中文旁的小号英文。列表只带英文书名，手机卡片不显示作者英文名。筛选标签的英文在 `facets.js` 的 `terms`，加标签时一并补；地区、筛选分组的英文在 `main.jsx` 开头，地图标题的英文在 `eras.js`。
- 顶栏背后的远山在 `src/Ridge.jsx`，只作衬底，颜色要淡到不影响读字。小图标只用在栏目和筛选分组上，书单和标签不加。
- `src/motion.jsx` 管所有转场：卡片换书、面板进退、地图推拉。只在旧画面和新画面之间做动画，状态立即更新。系统开启“减少动态效果”时全部跳过，浏览器测试也用这个方式，只有 `check_motion` 打开动画。
- 标题用衬线字体，`npm run build` 时由 `scripts/font.py` 从 `fonts/` 的底本裁出 `src/title.woff`，不手改、不提交。提示底本缺字时，用完整的 Noto Serif SC 重做底本。
- `src/facets.js` 是风格、套路、舞台等筛选项，按标签归类。新增标签后看看该归到哪一项。叙述性诡计一类的手法一标就剧透，不设筛选。
- `src/store.js` 管书房的保存、备份与分享链接。`localStorage.mystery` 的格式是 `{编号: {want, done, note}}`，旧数据要一直能读。
- 年代滑块范围 1820–2025 写在 `src/main.jsx`，与 `scripts/data.py` 的 `YEARS` 要一起改。
- `Map.jsx` 的 `presets` 决定各区域的视图范围。新增偏远地点后，要确认圆点仍在画面内，也不被右下角的缩放按钮挡住。
- `src/eras.js` 决定各年代地图的配色、纹样、国名、线路和小图，跟随年代滑块切换。国名起止年和线路开通年要查证，线路走向只是示意。历史疆界目前没有可用的开放数据，不画、不编。
- `src/relief.json`（海深、城区）、`src/gazetteer.json`（海、山、河、城市的中英文名与起止年份）、`src/shade.webp`（山影）由 `scripts/relief.py` 从 Natural Earth 生成，不手改；译名、建城年份、旧名改脚本里的表。要用的原始数据写在脚本开头。
- 地图上的名字都走 `Map.jsx` 的 `put()`，它负责避让；国名英文在 `src/eras.js` 的 `english`，圆点地名的英文是 `data/places.json` 的 `en`。
- 底部时间轴是 `src/River.jsx` 画的河，河面宽窄由各年作品数算出，加书后会自己变。
- 首次进入的简介在 `src/Welcome.jsx`，看过后记在 `localStorage.mysteryWelcome`。加了新功能要顺手更新它。
- 城市街区图在 `src/City.jsx`，底图 `src/cities.json` 由 `scripts/city.py` 从 OpenStreetMap 生成，不手改，图上必须留“© OpenStreetMap 贡献者”。街区坐标和出处写在 `data/spots.json`，作品场景用 `spot` 引用；只有原文或出版方写明街区的才加，没写明的不猜。
- 放大后出现的地标、动物小画在 `src/sights.js`：单线、约 28 像素见方，由 `Map.jsx` 的 `stand()` 找空处放，挤不下就不画；有明确建成年份的要填起始年。
- 名侦探的小剪影画在 `src/Figure.jsx`，名单、据点、外形说明与出处在 `data/detectives.json`。查得到的外形特征照画，查不到的衣帽按身份与时代画，不照影视形象；`look` 只写出处里有的内容；`place` 必须是他的作品已上图的地点。只写 `en` 的侦探没有剪影，但能按侦探筛选、连红线。名单要兼顾女性侦探和各大洲；顺序就是找位置的先后，男女穿插排。地图上的短名写 `short`。加侦探时，作品的 `detective`、`aliases.json` 也要对上。
- 红线在 `src/Threads.jsx`：选中一位作家或侦探、且上图地点有两处以上时，把地点就近连起来，不表示先后，也不要写成“路线”。
- 大地图与街区图之间的迷雾转场是 `src/motion.jsx` 的 `mist()`，由 `main.jsx` 的 `enter()` 调用。新地图立即就位，雾只盖在上面，不挡点击；关掉动效时直接切换。
- 会动的火车、船、飞机和夜间灯火在 `src/Life.jsx`，单独一张画布，不触发底图重画。动作要慢、要少；“减少动态效果”或目录里的“地图动效”关掉时（`localStorage.mysteryStill`）只画静止的一幅。伦敦街区图的雾在 `style.css` 的 `.fog`。
- `src/terrain.json` 由 `scripts/terrain.py` 从 Natural Earth 生成，不手改。全景底图先画好再平移，改 `Map.jsx` 的绘制后要试拖一下是否流畅。
