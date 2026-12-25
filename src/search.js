// 别名只参与匹配，不在页面上显示。
import {authors, detectives} from '../data/aliases.json'
import names from '../data/names.json'
// 忽略大小写、间隔号、标点和重音，因此「柯南道尔」可匹配「柯南·道尔」。
const plain = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/[·・•.,，。'’‘"“”「」《》:：\-‐–—]/g, '')
const has = (text, q) => { const t = plain(text); return plain(q).trim().split(/\s+/).every(x => t.includes(x)) }
export const matchAuthor = (a, q) => has([a, authors[a], names[a]].join(' '), q)
export const matchBook = (b, q) => has([b.title, b.en, b.author, names[b.author], authors[b.author], b.detective, detectives[b.detective], b.keys, b.country, b.continent, b.year, b.intro, ...b.tags,
  ...b.scenes.flatMap(s => [s.place, s.role, s.kind])].join(' '), q)
