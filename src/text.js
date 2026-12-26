// 按界面语言取文字。英文来自 data/english/，由 scripts/data.py 合成 src/english.json；缺英文时退回中文。
import E from './english.json'
import names from '../data/names.json'
import sleuths from '../data/detectives.json'
import {en} from './lang'
const pick=k=>s=>en&&E[k][s]||s
export const tag=pick('tags'),kind=pick('kinds'),country=pick('countries'),role=pick('roles'),place=pick('places'),author=a=>en&&names[a]||a
export const detective=d=>en&&sleuths[d]?.en||d
export const title=b=>en?b.en||E.books[b.id]?.title||b.title:b.title
export const intro=b=>en&&E.books[b.id]?.intro||b.intro||b.keys
// 没有查到正式英译本的，书名是本站暂译
export const draft=b=>en&&!b.en&&!!E.books[b.id]?.title
// 检索时用到的英文
export const words=b=>en?[title(b),intro(b),country(b.country),...b.tags.map(tag),...b.scenes.flatMap(s=>[place(s.place),role(s.role)])]:[]
export const localize=t=>{const e=en&&E.topics[t.id];return e?{...t,title:t.en,lead:e.lead,text:e.text,scenes:t.scenes.map((s,i)=>({...s,title:e.scenes[i][0],text:e.scenes[i][1],source:e.scenes[i][2]})),books:t.books.map(b=>({...b,note:e.notes[b.id]}))}:t}
