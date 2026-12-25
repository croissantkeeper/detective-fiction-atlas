// 别名只参与匹配，不在页面上显示。
import {authors, detectives} from '../data/aliases.json'
import names from '../data/names.json'
import {en} from './lang'
import {words} from './text'
// 忽略大小写、间隔号、标点和重音，因此「柯南道尔」可匹配「柯南·道尔」。
const plain = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/[·・•.,，。'’‘"“”「」《》:：\-‐–—]/g, '')
const has = (text, q) => { const t = plain(text); return plain(q).trim().split(/\s+/).every(x => t.includes(x)) }
// 英文按词首匹配，搜 art 不会搜出 heart
const starts = (text, q) => { const t = ' ' + String(text).split(/[\s\-–—\/]+/).map(plain).join(' '); return q.trim().split(/[\s\-–—\/]+/).every(x => t.includes(' ' + plain(x))) }
export const matchAuthor = (a, q) => has([a, authors[a], names[a]].join(' '), q)
export const matchBook = (b, q) => en && /^[\x20-\u024f’‘“”–—]*$/.test(q) ? starts([...words(b), b.title, b.author, names[b.author], authors[b.author], b.detective, detectives[b.detective], b.keys, b.year].join(' '), q) : has([b.title, b.en, b.author, names[b.author], authors[b.author], b.detective, detectives[b.detective], b.keys, b.country, b.continent, b.year, b.intro, ...b.tags,
  ...b.scenes.flatMap(s => [s.place, s.role, s.kind])].join(' '), q)
