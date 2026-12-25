import React,{useState,useRef,useLayoutEffect} from 'react'
import {Plus,Minus,LocateFixed} from 'lucide-react'
import data from './geo.json'
const paths=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,new Path2D(v)]))
import {glide,calm} from './motion'
import terrain from './terrain.json'
import {eraOf,labels,routes,vignettes} from './eras'
const icons=vignettes.map(([a,b,d,from=0,to=9999])=>({a,b,from,to,d:new Path2D(d)}))
// 地貌纹样，以落点为原点、约 10 像素见方
const marks={engraved:{mountain:'M-5 3 0-5 5 3M1-3l1 5M2.5-1l1 3',desert:'M-4 0h.6M0 2h.6M3-1h.6M-1-3h.6',taiga:'M0 4V-5M0-4l-3 4M0-4l3 4M0 0l-4 4M0 0l4 4',jungle:'M0 4V-1M-3-1a3 3 0 1 1 6 0z',ice:'M-5 0h4M1 2h4'},
 hatched:{mountain:'M-5 3 0-4 5 3M0-4 2 3',desert:'M-4 1q2-3 4 0t4 0',taiga:'M0 4V2M-3 2 0-5 3 2z',jungle:'M-4 2q0-4 2-4 0-3 3-2 3 0 2 3 2 1 1 3z',ice:'M-5 0h4M1 2h4'},
 plain:{mountain:'M-4 3 0-3 4 3',desert:'M-3 0h.6M1 2h.6M2-2h.6',taiga:'M-2 3 0-4 2 3z',jungle:'M-2 0a2 2 0 1 0 4 0 2 2 0 0 0-4 0',ice:'M-4 0h8'}}
const glyphs=Object.fromEntries(Object.entries(marks).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).map(([n,d])=>[n,new Path2D(d)]))]))
const alive=(y,from=0,to=9999)=>y>=from&&y<=to
// 每个视野：中心经度、中心纬度、经度跨度、纵向跨度（像素比例按 1.33 拉伸前）
const presets={全球:[10,-10,372],日本:[137,36,21,14],中国:[107,32,50,33],欧洲:[11,51,72,50],亚洲:[94,29,146,84],非洲:[15,1,78,106],北美洲:[-91,37,112,80],南美洲:[-57,-13,64,74],大洋洲:[163,-13,104,98],南极洲:[-36,-79,110,36]}
export default function Atlas({points,selected,onPick,focus,region,night,year}){
 const era=eraOf(year)
 const ref=useRef(),drag=useRef({}),layer=useRef({}),trip=useRef({}),[size,resize]=useState([1000,700]),[cam,set]=useState(null)
 const [w,h]=size,mobile=w<=760,left=mobile?0:Math.max(360,Math.min(w*.3,396)),[cx,cy,span,tall]=presets[region]
 const global=region==='全球'
 const base=[cx,cy,Math.min((w-left)/span,global?(h-155)/198:(h-130)/tall)]
 const ratio=global?Math.min(1.45,(h-155)/(150*base[2])):1.33
 const [lon,lat,s]=cam||base,ox=(w+left)/2-lon*s,oy=h*.5+lat*s*ratio
 // 接下来这一次视野变化用推镜头；拖动和滚轮跟手，不用
 const travel=()=>{trip.current.go=performance.now()}
 const halt=()=>{trip.current.go=0;trip.current.run?.stop()}
 function zoom(f,x=(w+left)/2,y=h/2){
 let ns=Math.min(240,Math.max(Math.min(w/490,base[2]),s*f))
 set([lon+(x-(w+left)/2)*(1/s-1/ns),lat-(y-h/2)*(1/s-1/ns)/ratio,ns])
 }
 useLayoutEffect(()=>{let ro=new ResizeObserver(([e])=>resize([e.contentRect.width,e.contentRect.height]));ro.observe(ref.current);return()=>ro.disconnect()},[])
 useLayoutEffect(()=>{travel();set(focus?[focus.lng,focus.lat,Math.max(12,(w-left)/17)]:null)},[focus,region,w])
 let groups=[]
 for(let q of [...points].sort((a,b)=>Number(b.place===selected)-Number(a.place===selected))){
 const p={...q,lng:q.lng+360*Math.round((lon-q.lng)/360)}
 const x=ox+p.lng*s,y=oy-p.lat*s*ratio
 // 初始视野里不画落在卡片下或画面外的点，移动地图后照常显示
 if(!cam&&!global&&(x<left||x>w||y<0||y>h))continue
 let g=groups.find(g=>Math.hypot((g.x-x)*.85,(g.y-y)*.72)<(g.items[0].continent!==p.continent?28:s<8?44:37))
 if(g){g.items.push(p);continue}groups.push({x,y,items:[p]})
 }
 useLayoutEffect(()=>{
 const canvas=ref.current,d=Math.min(2,window.devicePixelRatio)
 const view={ox,oy,sx:s,sy:-s*ratio,w,h},t=trip.current,now=performance.now(),moved=t.view&&['ox','oy','sx','sy'].some(k=>t.view[k]!==view[k])
 let from
 if(moved&&now-t.go<80&&t.view.w===w&&t.view.h===h&&!calm()){
 // 同一次操作里连续换了两次视野时，仍从用户看到的那一帧出发
 if(t.from&&now-t.at<30){t.run.stop();from=t.from}
 else{t.run?.stop();const shot=document.createElement('canvas');shot.className='shot';shot.width=canvas.width;shot.height=canvas.height;shot.getContext('2d').drawImage(canvas,0,0);from={shot,view:t.view};t.at=now}
 t.from=from}
 t.view=view
 canvas.width=w*d;canvas.height=h*d;const c=canvas.getContext('2d')
 const ink=night?'#a39f97':era.ink,land=night?'#2d2c2a':era.land,sea=night?'#191919':era.sea
 const X=a=>ox+a*s,Y=b=>oy-b*s*ratio
 c.scale(d,d);c.lineCap=c.lineJoin='round'
 // 海面：早期是罗盘方位线，之后是经纬网
 c.strokeStyle=ink;c.lineWidth=.6;c.globalAlpha=night?.13:.16;c.beginPath()
 if(year<1870)for(const [a,b] of [[-32,-6],[78,-30],[-150,8],[210,8]])for(let i=0;i<16;i++){const r=i*Math.PI/8,x=X(a),y=Y(b);c.moveTo(x+Math.cos(r)*13,y+Math.sin(r)*13);c.lineTo(x+Math.cos(r)*w*2,y+Math.sin(r)*w*2)}
 else{const g=s>14?5:15;for(let a=-540;a<=540;a+=g)if(X(a)>0&&X(a)<w){c.moveTo(X(a),0);c.lineTo(X(a),h)}for(let b=-90;b<=90;b+=g)if(Y(b)>0&&Y(b)<h){c.moveTo(0,Y(b));c.lineTo(w,Y(b))}}
 c.stroke();c.globalAlpha=1
 // 陆地、河湖与地貌：画在以 (0,0) 为原点的一份世界上
 const level=s<6?0:s<15?1:2,size=Math.max(.8,Math.min(1.2,s/(level===2?18:level?8:3)))
 function world(c,x0,x1,y0,y1){
 c.save();c.scale(s,s*ratio)
 const stroke=(k,color,width,alpha=1)=>{c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width/s;c.stroke(paths[k]);c.globalAlpha=1}
 // 海岸外的水纹
 if(era.style!=='plain')stroke('land',ink,9,.09)
 stroke('land',ink,4,.13)
 c.fillStyle=land;c.fill(paths.land,'evenodd')
 stroke('rivers',ink,.7,s>6?.5:.28)
 if(s>4){c.fillStyle=sea;c.fill(paths.lakes,'evenodd')}
 stroke('land',ink,.8,.75)
 if(s>6&&year>=1992)stroke('borders',ink,.7,.32)
 c.restore()
 // 地貌纹样：随缩放逐级加密
 c.strokeStyle=ink;c.lineWidth=.8/size
 for(const [kind,points] of Object.entries(terrain)){c.globalAlpha=kind==='mountain'?.85:.55
 for(const [i,[a,b,l]] of points.entries())if(l<=level&&(s>1.8||i%3===0)){const x=a*s,y=-b*s*ratio;if(x<x0-9||x>x1+9||y<y0-9||y>y1+9)continue
 c.save();c.translate(x,y);c.scale(size,size);c.stroke(glyphs[era.style][kind]);c.restore()}}
 c.globalAlpha=1
 }
 // 全景时陆地很密，先画成一张底图，拖动时只平移；放大后只画视野内的部分
 const key=[s,ratio,d,night,era.from].join()
 if(s<4.5&&layer.current.key!==key){
 const o=document.createElement('canvas');o.width=Math.ceil((360*s+40)*d);o.height=Math.ceil((180*s*ratio+40)*d)
 const q=o.getContext('2d');q.scale(d,d);q.lineCap=q.lineJoin='round';q.translate(180*s+20,90*s*ratio+20);world(q,-1e9,1e9,-1e9,1e9);layer.current={key,o}
 }
 for(const turn of [-360,0,360]){
 // 视野越过 180° 经线时，把世界再画一份接上
 if(turn+180<-ox/s||turn-180>(w-ox)/s)continue
 const x=X(turn);c.save()
 if(s<4.5){c.setTransform(1,0,0,1,0,0);c.drawImage(layer.current.o,Math.round((x-180*s-20)*d),Math.round((oy-90*s*ratio-20)*d))}
 else{c.translate(x,oy);world(c,-x,w-x,-oy,h-oy)}
 c.restore()
 }
 // 当年已开通的线路
 for(const r of routes)if(alive(year,r.from,r.to))for(const turn of [-360,0,360]){
 const q=r.at.map(([a,b])=>[X(a+turn),Y(b)]);if(q.every(p=>p[0]<0)||q.every(p=>p[0]>w))continue
 const line=()=>{c.beginPath();c.moveTo(...q[0]);if(r.kind==='rail')q.slice(1).forEach(p=>c.lineTo(...p));else{for(let i=1;i<q.length-1;i++)c.quadraticCurveTo(...q[i],(q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2);c.lineTo(...q.at(-1))}c.stroke()}
 c.globalAlpha=r.kind==='rail'?.62:.42;c.lineCap='butt';c.lineWidth=r.kind==='rail'?1.1:1
 c.setLineDash({sail:[2,4],steam:[7,4],rail:[],air:[1,5]}[r.kind]);if(r.kind==='air')c.lineCap='round',c.lineWidth=1.6
 line();if(r.kind==='rail'){c.lineWidth=5;c.setLineDash([1,6]);line()}c.setLineDash([])
 if(s>4){const m=q.length>>1,[x0,y0]=q[m-1],[x1,y1]=q[m],x=(x0+x1)/2,y=(y0+y1)/2;if(!groups.some(g=>Math.abs(g.x-x)<70&&Math.abs(g.y-y)<34)){c.globalAlpha=.75;c.fillStyle=ink;c.font='11px sans-serif';c.textAlign='center';c.fillText(r.name,x,y-7)}}
 }
 // 小图
 c.lineCap='round';c.strokeStyle=ink;c.fillStyle=night?'#222':land
 for(const v of icons)if(alive(year,v.from,v.to))for(const turn of [-360,0,360]){const x=X(v.a+turn),y=Y(v.b),k=s<4?1:1.35
 if(x<left+16||x>w-16||y<70||y>h-20||groups.some(g=>Math.abs(g.x-x)<46&&Math.abs(g.y-y)<44))continue
 c.save();c.globalAlpha=.72;c.translate(x,y);c.scale(k,k);c.lineWidth=1.1/k;c.stroke(v.d);c.restore()}
 if(year<1870){const x=X(-32),y=Y(-6);c.globalAlpha=.7;c.lineWidth=1;c.beginPath();c.arc(x,y,13,0,7);for(let i=0;i<8;i++){const r=i*Math.PI/4,k=i%2?8:17,e=.32;c.moveTo(x+Math.cos(r-e)*4,y+Math.sin(r-e)*4);c.lineTo(x+Math.cos(r)*k,y+Math.sin(r)*k);c.lineTo(x+Math.cos(r+e)*4,y+Math.sin(r+e)*4)}c.stroke()}
 c.globalAlpha=1
 if(from)t.run=glide(canvas,from.shot,from.view,view)
 },[w,h,s,ox,oy,night,ratio,year,points.length])
 // 缩放到能同时看见圆点内全部地点
 function fit(items){
 travel()
 const xs=items.map(q=>q.lng),ys=items.map(q=>q.lat),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys)
 set([(x0+x1)/2,(y0+y1)/2,Math.min(225,Math.max(s*1.5,Math.min((w-left)*.6/Math.max(.01,x1-x0),h*.5/ratio/Math.max(.01,y1-y0))))])
 }
 function down(e){halt();e.currentTarget.setPointerCapture(e.pointerId);drag.current[e.pointerId]=[e.clientX,e.clientY]}
 function move(e){let old=drag.current[e.pointerId];if(!old)return
 const [x,y]=old,other=Object.values(drag.current).find(a=>a!==old)
 if(other)zoom(Math.hypot(other[0]-e.clientX,other[1]-e.clientY)/Math.max(1,Math.hypot(other[0]-x,other[1]-y)))
 else set([Math.max(-180,Math.min(180,lon-(e.clientX-x)/s)),Math.min(85,Math.max(-90,lat+(e.clientY-y)/s/ratio)),s])
 drag.current[e.pointerId]=[e.clientX,e.clientY]}
 return <div className="atlas" data-era={era.from} style={night?undefined:{'--sea':era.sea}} onWheel={e=>{halt();zoom(e.deltaY<0?1.22:.82,e.clientX,e.clientY-ref.current.getBoundingClientRect().top)}}>
 <canvas ref={ref} onPointerDown={down} onPointerMove={move} onLostPointerCapture={e=>delete drag.current[e.pointerId]} onDoubleClick={e=>{travel();zoom(2,e.clientX,e.nativeEvent.offsetY)}}/>
 {labels.map(([a,b,n,from,to])=>{let x=ox+(a+360*Math.round((lon-a)/360))*s,y=oy-b*s*ratio,big=n.includes(' ');return alive(year,from,to)&&(!mobile||s>3)&&(s>7||big||s>2&&/帝国|大清|民国|苏联|英属|^俄|^中国$/.test(n))&&!groups.some(g=>Math.abs(x-g.x)<53&&Math.abs(y-g.y)<37)&&<span key={n+from} className={'geo '+(big?'big':'')} style={{left:x,top:y}}>{n}</span>})}
 <span className="era">{era.name}</span>
 {groups.map(({x,y,items})=>{let p=items[0],active=p.place===selected,count=new Set(items.flatMap(q=>q.books.map(b=>b.id))).size
 return <button key={p.place} aria-label={items.map(q=>q.place).join('、')+' · '+count+' 部'} className={'pin '+(p.continent==='南极洲'?'voyage ':'')+(active?'chosen':'')} style={{left:x,top:y}} title={items.map(t=>t.place).join('、')} onClick={()=>{onPick(p,items);if(items.length>1)fit(items)}}><span>{count}</span><em>{items.length>1?(!active&&s<5&&items.length>=3?p.continent:p.place+'等'):p.place}</em></button>})}
 <div className="zoom"><button title="放大" onClick={()=>{travel();zoom(1.65)}}><Plus/></button><button title="缩小" onClick={()=>{travel();zoom(.61)}}><Minus/></button><button title="复位" onClick={()=>{travel();set(null)}}><LocateFixed/></button></div>
 </div>
}