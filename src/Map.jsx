import React,{useState,useRef,useLayoutEffect} from 'react'
import {Plus,Minus,LocateFixed} from 'lucide-react'
import data from './geo.json'
const paths=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,new Path2D(v)]))
const labels=[[-107,54,'加拿大'],[-100,37,'美国'],[-58,-14,'南 美 洲'],[-37,36,'大 西 洋'],[17,10,'非 洲'],[77,45,'亚 洲'],[25,53,'欧 洲'],[98,62,'俄 罗 斯'],[102,32,'中国'],[80,20,'印度'],[8,28,'撒哈拉沙漠'],[48,25,'沙特阿拉伯'],[109,47,'蒙古'],[134,-23,'澳大利亚'],[76,-9,'印 度 洋'],[162,13,'太 平 洋'],[-42,71,'格陵兰'],[138,39,'日本'],[12,43,'意大利'],[10,51,'德国'],[-4,40,'西班牙'],[3,46,'法国'],[-3,55,'英国'],[30,26,'埃及'],[35,39,'土耳其']]
const presets={全球:[34,-13,320],日本:[137,36,21],中国:[107,32,50],欧洲:[14.5,49.5,54],亚洲:[90,31,126],非洲:[15,-2,78],北美洲:[-91,33,76],南美洲:[-56,-19,72],大洋洲:[158,-34,65],南极洲:[-36,-79,110]}
export default function Atlas({points,selected,onPick,focus,region,night}){
 const ref=useRef(),drag=useRef({}),[size,resize]=useState([1000,700]),[cam,set]=useState(null)
 const [w,h]=size,mobile=w<=760,left=mobile?0:Math.max(360,Math.min(w*.3,396)),[cx,cy,span]=presets[region]
 const global=region==='全球'
 const base=[cx,cy,Math.min((w-left)/span,global?(h-155)/198:(h-130)/(region==='非洲'?95:region==='南极洲'?36:region==='亚洲'?65:span*.65))]
 const ratio=global?Math.min(1.45,(h-155)/(150*base[2])):1.33
 const [lon,lat,s]=cam||base,ox=(w+left)/2-lon*s,oy=h*.5+lat*s*ratio
 function zoom(f,x=(w+left)/2,y=h/2){
 let ns=Math.min(240,Math.max(Math.min(w/490,base[2]),s*f))
 set([lon+(x-(w+left)/2)*(1/s-1/ns),lat-(y-h/2)*(1/s-1/ns)/ratio,ns])
 }
 useLayoutEffect(()=>{let ro=new ResizeObserver(([e])=>resize([e.contentRect.width,e.contentRect.height]));ro.observe(ref.current);return()=>ro.disconnect()},[])
 useLayoutEffect(()=>{set(focus?[focus.lng,focus.lat,Math.max(12,(w-left)/17)]:null)},[focus,region,w])
 useLayoutEffect(()=>{
 const canvas=ref.current,d=Math.min(2,window.devicePixelRatio)
 canvas.width=w*d;canvas.height=h*d;const c=canvas.getContext('2d')
 c.scale(d,d);c.translate(ox,oy);c.scale(s,s*ratio)
 const stroke=(k,color,width)=>{c.strokeStyle=color;c.lineWidth=width/s;c.stroke(paths[k])}
 c.fillStyle=night?'#313131':'#fdfcf9';c.fill(paths.land,'evenodd')
 stroke('land',night?'#666563':'#bbb9b4',.8)
 if (s>6)stroke('borders',night?'#535353':'#dedcd7',.7)
 },[w,h,s,ox,oy,night,ratio])
 let groups=[]
 for(let p of [...points].sort((a,b)=>Number(b.place===selected)-Number(a.place===selected))){
 const x=ox+p.lng*s,y=oy-p.lat*s*ratio
 let g=groups.find(g=>g.items[0].continent===p.continent && Math.hypot((g.x-x)*.85,(g.y-y)*.72)<(s<8?44:37))
 if(g){g.items.push(p);continue}groups.push({x,y,items:[p]})
 }
 // 缩放到能同时看见圆点内全部地点
 function fit(items){
 const xs=items.map(q=>q.lng),ys=items.map(q=>q.lat),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys)
 set([(x0+x1)/2,(y0+y1)/2,Math.min(225,Math.max(s*1.5,Math.min((w-left)*.6/Math.max(.01,x1-x0),h*.5/ratio/Math.max(.01,y1-y0))))])
 }
 function down(e){e.currentTarget.setPointerCapture(e.pointerId);drag.current[e.pointerId]=[e.clientX,e.clientY]}
 function move(e){let old=drag.current[e.pointerId];if(!old)return
 const [x,y]=old,other=Object.values(drag.current).find(a=>a!==old)
 if(other)zoom(Math.hypot(other[0]-e.clientX,other[1]-e.clientY)/Math.max(1,Math.hypot(other[0]-x,other[1]-y)))
 else set([Math.max(-180,Math.min(180,lon-(e.clientX-x)/s)),Math.min(85,Math.max(-90,lat+(e.clientY-y)/s/ratio)),s])
 drag.current[e.pointerId]=[e.clientX,e.clientY]}
 return <div className="atlas" onWheel={e=>zoom(e.deltaY<0?1.22:.82,e.clientX,e.clientY-ref.current.getBoundingClientRect().top)}>
 <canvas ref={ref} onPointerDown={down} onPointerMove={move} onLostPointerCapture={e=>delete drag.current[e.pointerId]} onDoubleClick={e=>zoom(2,e.clientX,e.nativeEvent.offsetY)}/>
 {labels.map(([a,b,n],i)=>{let x=ox+a*s,y=oy-b*s*ratio;return (!mobile||s>3)&&(s>7||[2,3,4,5,6,14,15].includes(i))&&!groups.some(g=>Math.abs(x-g.x)<53&&Math.abs(y-g.y)<37)&&<span key={n} className={'geo '+(n.includes(' ')?'big':'')} style={{left:x,top:y}}>{n}</span>})}
 {groups.map(({x,y,items})=>{let p=items[0],active=p.place===selected,count=new Set(items.flatMap(q=>q.books.map(b=>b.id))).size
 return <button key={p.place} aria-label={items.map(q=>q.place).join('、')+' · '+count+' 部'} className={'pin '+(p.continent==='南极洲'?'voyage ':'')+(active?'chosen':'')} style={{left:x,top:y}} title={items.map(t=>t.place).join('、')} onClick={()=>{onPick(p,items);if(items.length>1)fit(items)}}><span>{count}</span><em>{items.length>1?(!active&&s<5&&items.length>=3?p.continent:p.place+'等'):p.place}</em></button>})}
 <div className="zoom"><button title="放大" onClick={()=>zoom(1.65)}><Plus/></button><button title="缩小" onClick={()=>zoom(.61)}><Minus/></button><button title="复位" onClick={()=>set(null)}><LocateFixed/></button></div>
 </div>
}