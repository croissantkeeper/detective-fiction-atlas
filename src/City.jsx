// 城市街区图：铺在主地图的位置，标出作品写到的街区。底图由 scripts/city.py 从 OpenStreetMap 生成。
import React,{useState,useRef,useLayoutEffect} from 'react'
import {Plus,Minus,LocateFixed,ChevronLeft} from 'lucide-react'
import data from './cities.json'
import spots from '../data/spots.json'
import {eraOf} from './eras'
import {tr,en} from './lang'
export {spots}
export const cities=data
const paths=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,Object.fromEntries(['land','water','park','main','minor','rail'].filter(n=>v[n]).map(n=>[n,new Path2D(v[n])]))]))
const both=(zh,e)=>en?e:<>{zh}<i lang="en">{e}</i></>
export default function City({still,name,books,rest,spot,onPick,onRest,close,night,year}){
 const town=data[name],[x0,y0,x1,y1]=town.box,ratio=1/Math.cos((y0+y1)/2*Math.PI/180),era=eraOf(year)
 const ref=useRef(),drag=useRef({}),sheet=useRef({}),[[w,h],resize]=useState([1000,700]),[cam,set]=useState(null)
 const mobile=w<=760,left=mobile?0:Math.max(360,Math.min(w*.3,396))
 // 最小也要铺满画面；左侧卡片底下允许留空
 const least=Math.max((w-left)/(x1-x0),h/(y1-y0)/ratio),fit=s=>Math.min(least*14,Math.max(least,s))
 const hold=([a,b,s])=>{s=fit(s);const p=(w-left)/2/s,q=h/2/s/ratio;return [Math.min(x1-p,Math.max(x0+p,a)),Math.min(y1-q,Math.max(y0+q,b)),s]}
 const home=hold([town.view[0],town.view[1],(w-left)/town.view[2]]),[lon,lat,s]=cam?hold(cam):home
 const ox=(w+left)/2-lon*s,oy=h/2+lat*s*ratio
 function zoom(f,x=(w+left)/2,y=h/2){const n=fit(s*f);set([lon+(x-(w+left)/2)*(1/s-1/n),lat-(y-h/2)*(1/s-1/n)/ratio,n])}
 useLayoutEffect(()=>{const ro=new ResizeObserver(([e])=>resize([e.contentRect.width,e.contentRect.height]));ro.observe(ref.current);return()=>ro.disconnect()},[])
 // 选中的街区不在画面里时，把它移进来
 useLayoutEffect(()=>{const p=spots[spot];if(!p)return;const x=ox+p.lng*s,y=oy-p.lat*s*ratio;if(x<left+30||x>w-60||y<70||y>h-60)set([p.lng,p.lat,s])},[spot,w])
 const groups=[]
 for(const [k,list] of Object.entries(books).sort((a,b)=>(b[0]===spot)-(a[0]===spot))){
 const p=spots[k],x=ox+p.lng*s,y=oy-p.lat*s*ratio,g=groups.find(g=>Math.hypot(g.x-x,(g.y-y)*.8)<34)
 if(g)g.items.push([k,list]);else groups.push({x,y,items:[[k,list]]})}
 const boxes=groups.map(g=>[g.x-15,g.y-15,g.x+15,g.y+15]).concat([[w-80,h-190,w,h],[w-300,h-60,w,h],[0,0,left,h]],mobile?[[0,0,w,62],[0,62,175,150],[w-150,62,w,110]]:[[w-260,0,w,88],[left,h-60,left+470,h]]),texts=[]
 // 街区名放在圆点下方，叠得上的先收起，放大或悬停时出现；选中的总是显示
 const free=o=>!boxes.some(p=>o[0]<p[2]&&o[2]>p[0]&&o[1]<p[3]&&o[3]>p[1])
 for(const g of [...groups].sort((a,b)=>b.items.some(i=>i[0]===spot)-a.items.some(i=>i[0]===spot)||b.items.length-a.items.length)){
 const p=spots[g.items[0][0]],q=(en?p.en.length*3.5+(g.items.length>1?9:0):Math.max((p.name.length+(g.items.length>1))*6.7,p.en.length*2.7))+3,o=[g.x-q,g.y+17,g.x+q,g.y+(en?33:46)]
 if(g.items.some(i=>i[0]===spot)||free(o)){boxes.push(o);g.named=true}}
 for(const [a,b,zh,e,kind] of town.marks){
 const x=ox+a*s,y=oy-b*s*ratio,q=(en?e.length*3.2:Math.max(zh.length*7,e.length*2.8))+4,box=[x-q,y-15,x+q,y+15]
 if(x<0||x>w||y<0||y>h||!free(box))continue
 boxes.push(box);texts.push({x,y,zh,e,kind})}
 useLayoutEffect(()=>{
 const canvas=ref.current,d=Math.min(devicePixelRatio||1,2),key=[name,s,w,h,night,era.from].join()
 // 街道很密，先画成比画面大一圈的底图，拖动时只平移
 let l=sheet.current;const again=l.key===key
 if(!again||-ox<l.x||-oy<l.y||w-ox>l.x+l.w||h-oy>l.y+l.h){
 const m=again?.4:0;l=sheet.current={key,x:-ox-w*m,y:-oy-h*m,w:w*(1+2*m),h:h*(1+2*m)}
 const o=l.o=document.createElement('canvas');o.width=Math.ceil(l.w*d);o.height=Math.ceil(l.h*d);paint(o,d,-l.x,-l.y)}
 canvas.width=w*d;canvas.height=h*d;canvas.getContext('2d').drawImage(l.o,Math.round((l.x+ox)*d),Math.round((l.y+oy)*d))
 },[w,h,s,ox,oy,night,year,name])
 function paint(o,d,ox,oy){
 const c=o.getContext('2d'),ink=night?'#a39f97':era.ink,land=night?'#2d2c2a':era.land,water=night?'#1c2529':'#cfdde4',p=paths[name],k=s/1e4
 c.fillStyle=land;c.fillRect(0,0,o.width,o.height)
 // 坐标以万分之一度存放，y 朝下
 c.setTransform(d*k,0,0,d*k*ratio,d*ox,d*oy);c.lineCap=c.lineJoin='round'
 if(p.land){c.fillStyle=water;c.fillRect(x0*1e4,-y1*1e4,(x1-x0)*1e4,(y1-y0)*1e4);c.fillStyle=land;c.fill(p.land)}
 c.fillStyle=night?'#34403a':'#7f9a78';c.globalAlpha=night?.75:.2;if(p.park)c.fill(p.park,'evenodd')
 c.globalAlpha=1;c.fillStyle=water;c.fill(p.water,'evenodd')
 const near=Math.min(2.2,Math.max(1,s/least/2)),line=(n,width,alpha,dash=[])=>{if(!p[n])return;c.strokeStyle=ink;c.globalAlpha=alpha;c.lineWidth=width/k;c.setLineDash(dash.map(v=>v/k));c.stroke(p[n])}
 c.strokeStyle=night?'#8fb0c2':'#4f6f82';c.globalAlpha=.45;c.lineWidth=.8/k;c.stroke(p.water);if(p.land)c.stroke(p.land)
 line('minor',.7*near,.3);line('main',1.15*near,.5);line('rail',1,.55,[5,4])
 }
 function move(e){const old=drag.current[e.pointerId];if(!old)return
 const [x,y]=old,other=Object.entries(drag.current).find(([k])=>k!==String(e.pointerId))?.[1]
 if(other)zoom(Math.hypot(other[0]-e.clientX,other[1]-e.clientY)/Math.max(1,Math.hypot(other[0]-x,other[1]-y)))
 else set([lon-(e.clientX-x)/s,lat+(e.clientY-y)/s/ratio,s])
 drag.current[e.pointerId]=[e.clientX,e.clientY]}
 return <div className="atlas town" onWheel={e=>zoom(e.deltaY<0?1.22:.82,e.clientX,e.clientY-ref.current.getBoundingClientRect().top)}>
 <canvas ref={ref} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current[e.pointerId]=[e.clientX,e.clientY]}} onPointerMove={move} onLostPointerCapture={e=>delete drag.current[e.pointerId]} onDoubleClick={e=>zoom(2,e.clientX,e.nativeEvent.offsetY)}/>
 {name==='伦敦'&&<div className={'fog'+(still?' still':'')} aria-hidden="true"><i/><i/></div>}
 {texts.map(m=><span key={m.zh+m.x} className={'geo '+({river:'river',park:'park'}[m.kind]||'line')} style={{left:m.x,top:m.y}}>{both(m.zh,m.e)}</span>)}
 <div className="era">{en?town.en:name}{!en&&<i lang="en">{town.en}</i>}<small>{tr('街道是今天的样子','Streets as they are today')}</small></div>
 {groups.map(({x,y,items,named})=>{const [k]=items[0],p=spots[k],all=[...new Set(items.flatMap(i=>i[1]))],title=items.map(i=>en?spots[i[0]].en:spots[i[0]].name).join(tr('、',', '))
 return <button key={k} className={'pin '+(items.some(i=>i[0]===spot)?'chosen':named?'':'quiet')} style={{left:x,top:y}} title={title} aria-label={title+tr(' · '+all.length+' 部',' · '+all.length+(all.length>1?' works':' work'))} onClick={()=>onPick(all,(en?p.en:p.name)+(items.length>1?tr('等 '+items.length+' 处',' and '+(items.length-1)+' more'):''))}><span>{all.length}</span><em>{en?p.en+(items.length>1?' +'+(items.length-1):''):<>{p.name+(items.length>1?'等':'')}<i lang="en">{p.en}</i></>}</em></button>})}
 <div className="leave"><button onClick={close}><ChevronLeft/>{tr('返回世界地图','World map')}</button>{rest.length>0&&<button onClick={()=>onRest(rest)}>{tr(`另有 ${rest.length} 部只写到${name}`,`${rest.length} more set somewhere in ${town.en}`)}</button>}<a className="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap {tr('贡献者','contributors')}</a></div>
 <div className="zoom"><button title={tr('放大','Zoom in')} onClick={()=>zoom(1.65)}><Plus/></button><button title={tr('缩小','Zoom out')} onClick={()=>zoom(.61)}><Minus/></button><button title={tr('复位','Reset view')} onClick={()=>set(null)}><LocateFixed/></button></div>
 </div>
}
