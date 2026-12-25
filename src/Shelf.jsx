import React,{useState} from 'react'
import {Download,Upload,Link2,MapPin} from 'lucide-react'
import {save,link,clean,merge} from './store'

export default function Shelf({store,books,update,results,showMap}){
 const [tab,pick]=useState('全部'),[tip,say]=useState(''),[share,open]=useState('')
 const mine=books.filter(b=>store[b.id]),want=mine.filter(b=>store[b.id].want&&!store[b.id].done),done=mine.filter(b=>store[b.id].done)
 const lists={全部:mine,想读:want,已读:done,有笔记:mine.filter(b=>store[b.id].note)}
 const places=new Set(done.flatMap(b=>b.country||b.continent)).size
 async function read(e){
 const file=e.target.files[0];e.target.value='';if(!file)return
 try{const raw=JSON.parse(await file.text()),got=clean(raw.books||raw,id=>books.some(b=>b.id===id)),n=Object.keys(got).length
 if(!n)return say('这个文件里没有找到书单。');update(merge(store,got));say('已并入 '+n+' 部作品，原有标记都保留。')}catch{say('没能读懂这个文件。请选择从这里导出的备份。')}
 }
 async function copy(){const url=link(store);try{await navigator.clipboard.writeText(url);say('链接已复制。在另一台设备打开，就能并入那边的书房。链接不含笔记。')}catch{open(url);say('请手动复制下面的链接。')}}
 return <><p className="count"><b>{done.length}</b> 部已读 <b>{want.length}</b> 部想读 <b>{places}</b> 个国家和地区去过</p>
 <div className="chips">{Object.entries(lists).map(([k,v])=><button key={k} aria-pressed={tab===k} className={tab===k?'sel':''} onClick={()=>pick(k)}>{k} {v.length}</button>)}</div>
 {mine.length?results(lists[tab]):<p>书房还是空的。看到感兴趣的作品，点书名旁的书签，就会放进这里。</p>}
 {mine.length>0&&<button className="primary" onClick={showMap}><MapPin/>在地图上看我的书</button>}
 <h3>保存与换设备</h3><p>书房自动存在这台设备的浏览器里，关掉网页再来还在。清除浏览器数据会一起清掉，建议偶尔导出备份。</p>
 <div className="actions"><button disabled={!mine.length} onClick={()=>save(store)}><Download/>导出备份</button><label className="file"><Upload/>导入备份<input type="file" accept=".json,application/json" onChange={read}/></label><button disabled={!mine.length} onClick={copy}><Link2/>复制书房链接</button></div>
 {share&&<input className="field" readOnly value={share} onFocus={e=>e.target.select()}/>}<p role="status">{tip}</p></>
}
