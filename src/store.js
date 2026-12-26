// 我的书房：标记与笔记存在浏览器里，可导出成文件，也可用链接带到别的设备。
import {tr} from './lang'
const KEY='mystery',VIEW='mysteryView'
const json=k=>{try{return JSON.parse(localStorage[k]||'{}')||{}}catch{return {}}}
// 只留认得的作品和字段，外来的文件与链接都先过这一道
export function clean(raw,has){
 const out={}
 if(raw&&typeof raw==='object')for(const [id,v] of Object.entries(raw)){
 if(!has(+id)||!v||typeof v!=='object')continue
 const x={};if(v.want===true)x.want=true;if(v.done===true)x.done=true
 if(typeof v.note==='string'&&v.note.trim())x.note=v.note.slice(0,1000)
 if(Object.keys(x).length)out[+id]=x}
 return out
}
export const load=has=>clean(json(KEY),has)
export function keep(store){
 try{localStorage[KEY]=JSON.stringify(store);navigator.storage?.persist?.().catch(()=>{});return true}catch{return false}
}
// 合并时两边的标记都保留；同一本书已有笔记的，以本机为准
export function merge(mine,other){
 const out={...mine};for(const [id,v] of Object.entries(other))out[id]={...v,...mine[id],...(v.want||mine[id]?.want?{want:true}:{}),...(v.done||mine[id]?.done?{done:true}:{})}
 return out
}
export const view=()=>json(VIEW)
export const keepView=v=>{try{localStorage[VIEW]=JSON.stringify(v)}catch{}}
// 地图上慢慢动的火车、船和灯火，可以在目录里关掉
export const still=()=>{try{return localStorage.mysteryStill==='1'}catch{return false}}
export const keepStill=v=>{try{v?localStorage.mysteryStill='1':delete localStorage.mysteryStill}catch{}}
export function save(store){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'推理小说地图',saved:new Date().toISOString().slice(0,10),books:store},null,1)],{type:'application/json'}))
 a.download=tr('我的推理书房.json','my-mystery-study.json');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
const pack=(store,k)=>Object.keys(store).filter(i=>store[i][k]).map(i=>(+i).toString(36)).join('.')
// 书单放在 # 之后，不会发给服务器；笔记不写进链接
export const link=store=>location.href.split('#')[0]+'#shelf='+pack(store,'want')+'~'+pack(store,'done')
export function fromLink(has){
 const m=location.hash.match(/^#shelf=([0-9a-z.]*)~([0-9a-z.]*)$/);if(!m)return null
 const raw={};['want','done'].forEach((k,i)=>m[i+1].split('.').filter(Boolean).forEach(s=>{const id=parseInt(s,36);raw[id]={...raw[id],[k]:true}}))
 return clean(raw,has)
}
