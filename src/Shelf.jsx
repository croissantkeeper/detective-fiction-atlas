import React,{useState} from 'react'
import {Download,Upload,Link2,MapPin} from 'lucide-react'
import {save,link,clean,merge} from './store'
import {tr} from './lang'
const listNames={全部:'All',想读:'To read',已读:'Read',有笔记:'With notes'}

export default function Shelf({store,books,update,results,showMap}){
 const [tab,pick]=useState('全部'),[tip,say]=useState(''),[share,open]=useState('')
 const mine=books.filter(b=>store[b.id]),want=mine.filter(b=>store[b.id].want&&!store[b.id].done),done=mine.filter(b=>store[b.id].done)
 const lists={全部:mine,想读:want,已读:done,有笔记:mine.filter(b=>store[b.id].note)}
 const places=new Set(done.flatMap(b=>b.country||b.continent)).size
 async function read(e){
 const file=e.target.files[0];e.target.value='';if(!file)return
 try{const raw=JSON.parse(await file.text()),got=clean(raw.books||raw,id=>books.some(b=>b.id===id)),n=Object.keys(got).length
 if(!n)return say(tr('这个文件里没有找到书单。','No book list found in this file.'));update(merge(store,got));say(tr('已并入 '+n+' 部作品，原有标记都保留。','Added '+n+(n===1?' book':' books')+'. Your existing marks are kept.'))}catch{say(tr('没能读懂这个文件。请选择从这里导出的备份。','Could not read this file. Please choose a backup exported from here.'))}
 }
 async function copy(){const url=link(store);try{await navigator.clipboard.writeText(url);say(tr('链接已复制。在另一台设备打开，就能并入那边的书房。链接不含笔记。','Link copied. Open it on another device to add these books there. Notes are not included.'))}catch{open(url);say(tr('请手动复制下面的链接。','Please copy the link below by hand.'))}}
 return <><p className="count"><b>{done.length}</b> {tr('部已读','read')} <b>{want.length}</b> {tr('部想读','to read')} <b>{places}</b> {tr('个国家和地区去过','countries and regions visited')}</p>
 <div className="chips">{Object.entries(lists).map(([k,v])=><button key={k} aria-pressed={tab===k} className={tab===k?'sel':''} onClick={()=>pick(k)}>{tr(k,listNames[k])} {v.length}</button>)}</div>
 {mine.length?results(lists[tab]):<p>{tr('书房还是空的。看到感兴趣的作品，点书名旁的书签，就会放进这里。','Your study is empty. Click the bookmark beside a title and the book will appear here.')}</p>}
 {mine.length>0&&<button className="primary" onClick={showMap}><MapPin/>{tr('在地图上看我的书','Show my books on the map')}</button>}
 <h3>{tr('保存与换设备','Saving and moving devices')}</h3><p>{tr('书房自动存在这台设备的浏览器里，关掉网页再来还在。清除浏览器数据会一起清掉，建议偶尔导出备份。','Your study is saved automatically in this browser. Clearing browser data removes it, so export a backup now and then.')}</p>
 <div className="actions"><button disabled={!mine.length} onClick={()=>save(store)}><Download/>{tr('导出备份','Export backup')}</button><label className="file"><Upload/>{tr('导入备份','Import backup')}<input type="file" accept=".json,application/json" onChange={read}/></label><button disabled={!mine.length} onClick={copy}><Link2/>{tr('复制书房链接','Copy study link')}</button></div>
 {share&&<input className="field" readOnly value={share} onFocus={e=>e.target.select()}/>}<p role="status">{tip}</p></>
}
