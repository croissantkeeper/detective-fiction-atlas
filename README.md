# Detective Fiction Atlas · 推理小说地图

**English** | [中文](README.zh.md)

Browse detective fiction on a world map, by where the stories take place. Close to a thousand works, from Baker Street to Siberia, with the whole site in both English and Chinese.

**Open the atlas: <https://croissantkeeper.github.io/detective-fiction-atlas/?lang=en>**

[![Map of Asia with numbered pins, small detective figures and a case card for Newcomer](docs/asia-en.webp)](https://croissantkeeper.github.io/detective-fiction-atlas/?lang=en)

It is a single-page site with no back end, built with React, Vite and Canvas. It can also be downloaded and opened offline.

## What you can do

### Follow a detective with red thread

Pick an author or a detective whose stories have two or more places on the map, and the places are joined with red thread. The thread links nearby places. It does not show the order of events.

![Sherlock Holmes's places joined with red thread, from Cornwall to London and Switzerland](docs/thread-en.webp)

### Step down to street level

London, Tokyo, Paris and Shanghai have street maps. A work gets a pin on a street map only when its text or publisher names the neighbourhood.

![Street map of London with pins at Baker Street, Piccadilly Circus and London Bridge](docs/london-en.webp)

### Travel through time

Drag the river at the bottom to set the latest publication year. The map changes with it: country names, railways, shipping lines and air routes follow the period. There is a night mode too.

![Asia at night with the year set to 1935, showing period country names and city lights](docs/night-en.webp)

### And more

<img src="docs/phone-en.webp" width="240" align="right" alt="The atlas on a phone, showing Europe">

- **Search and filter** by title, author, place, style, plot device or setting.
- **Topics**: short curated tours, such as railway mysteries and snowbound mansions.
- **Detectives**: small figures stand by their home cities, each with a profile and a list of cases.
- **My Study**: mark works to read or finished, and keep notes. Everything stays in your browser. You can export a backup or copy a link to move your marks to another device.
- **No spoilers**: summaries set up the case and leave out the culprit, the method and the ending.
- **Phones** are supported.

<br clear="right">

## How it works

`data/` is the only source of truth. Everything else is generated from it.

```mermaid
flowchart LR
  A["data/<br>one JSON file per work,<br>plus places and sources"] --> B{"data.py check<br>references, sources,<br>translations"}
  B -->|passes| C["npm run build"]
  C --> D["dist/index.html<br>the whole site in one file"]
  C --> E["exports/<br>SQLite, CSV, GeoJSON"]
  D --> F["Browser tests<br>desktop, tablet, phone"]
  F -->|main branch| G["GitHub Pages"]
```

### Evidence for each place

Every scene is graded by its source, and the map is strict by default.

| Grade | Source | On the map |
|---|---|---|
| 原著 Original text | The work itself | Yes, if it has coordinates |
| 出版方 Publisher | The publisher's own description | Yes, if it has coordinates |
| 目录 Catalogue | Library and book catalogues | Only when turned on in Filter |
| 二手 Secondary | Encyclopedias and other second-hand accounts | Only when turned on in Filter |

Works with no named city, or with an invented one, stay searchable but get no made-up coordinates.

### Data files

| Location | Contents |
|---|---|
| `data/books/<id>.json` | One file per work: bibliography, summary, scenes and evidence |
| `data/places.json` | Places and coordinates, referenced by scenes |
| `data/sources.json` | Source links and retrieval records, referenced by scenes |
| `data/aliases.json` | Search aliases for authors and detectives |
| `data/names.json` | Authors' names in Latin script |
| `data/detectives.json` | Detectives' names in Latin script; those with a figure also have a home city, description and source |
| `data/spots.json` | Neighbourhoods on the street maps, with coordinates and sources |
| `data/english/` | English summaries, provisional titles, place notes, tags and topics |
| `data/topics/<name>.json` | Topics: introduction, period background and book list |
| `data/research/` | Working notes such as candidate works and checks; not part of the site |

### Adding a work

1. Add any new places and sources to `data/places.json` and `data/sources.json`.
2. Copy a similar file in `data/books/`. Use the highest existing number plus one, and give the file the same name.
3. Add the English summary, place notes and any new tags in `data/english/`.
4. Run `python scripts/data.py check`. It reports duplicates, broken references, missing sources and missing translations.

Data fields and tags are written in Chinese. The English version is a translation layer on top of them.

## Downloads

Each push is checked, built and tested by GitHub Actions, and `main` is then published to the address above. For an offline copy or the data, open the latest successful run under Actions and download `detective-fiction-atlas`:

- `dist/index.html`: open it directly in a browser
- `exports/`: `atlas.sqlite`, two CSV tables and a GeoJSON map (file names are in Chinese)

## Local development

Requires Node 22.12+ and Python 3.9+.

```sh
npm ci
npm run dev
npm run build
pip install fonttools playwright && playwright install chromium && python tests/e2e.py
```

## Notes and credits

- Pins usually mark a city or a nearby town, not an exact address. The Antarctic track is a fictional ship's position from a novel.
- Some years come from serialisation or from an edition in another language.
- English titles marked as provisional are our own translations of works with no official English edition.
- The base map, sea depth, hill shading, urban areas and landforms come from Natural Earth (public domain). Founding years of cities draw on Wikidata (CC0). Coordinates come from Wikidata and GeoNames (CC BY 4.0), with city points selected and names translated.
- Period country names and routes are indicative. Historical borders are not shown.
- Streets, railways, water and parks on the street maps are © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, under ODbL 1.0. The simplified `src/cities.json` is shared under the same licence.
- The title font is subset from Noto Serif SC (SIL OFL 1.1). See `fonts/OFL.txt`.
- Copyright and map compliance need a separate review before any formal public release.
