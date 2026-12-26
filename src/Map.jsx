import React,{useState,useRef,useLayoutEffect} from 'react'
import {Plus,Minus,LocateFixed,Map as MapIcon} from 'lucide-react'
import data from './geo.json'
const paths=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,new Path2D(v)]))
import {glide,calm} from './motion'
import {tr,en as isEn} from './lang'
import {place as placeName,detective} from './text'
import terrain from './terrain.json'
import {eras,eraOf,labels,english,routes,vignettes} from './eras'
import {shapes,sights} from './sights'
import Life from './Life'
import Threads from './Threads'
import Figure from './Figure'
import relief from './relief.json'
import names from './gazetteer.json'
import shadeUrl from './shade.webp'
const [shelf,slope,deep,urban]=['shelf','slope','deep','urban'].map(k=>new Path2D(relief[k]))
// 山脉阴影是白底灰图，换成透明底的黑影，叠在哪种底色上都行
const shade=new Promise(done=>{const img=new Image();img.onload=()=>{
 const o=document.createElement('canvas');o.width=img.width;o.height=img.height;const c=o.getContext('2d');c.drawImage(img,0,0)
 const p=c.getImageData(0,0,o.width,o.height),a=p.data;for(let i=0;i<a.length;i+=4){a[i+3]=a[i]>250?0:255-a[i];a[i]=a[i+1]=a[i+2]=40}
 c.putImageData(p,0,0);done(o)};img.onerror=()=>done(null);img.src=shadeUrl})
const icons=vignettes.map(([a,b,d,from=0,to=9999])=>({a,b,from,to,d:new Path2D(d)}))
const drawn=Object.fromEntries(Object.entries(shapes).map(([k,d])=>[k,new Path2D(d)]))
// 地貌纹样，以落点为原点、约 10 像素见方
const marks={engraved:{mountain:'M-5 3 0-5 5 3M1-3l1 5M2.5-1l1 3',desert:'M-4 0h.6M0 2h.6M3-1h.6M-1-3h.6',taiga:'M0 4V-5M0-4l-3 4M0-4l3 4M0 0l-4 4M0 0l4 4',jungle:'M0 4V-1M-3-1a3 3 0 1 1 6 0z',ice:'M-5 0h4M1 2h4'},
 hatched:{mountain:'M-5 3 0-4 5 3M0-4 2 3',desert:'M-4 1q2-3 4 0t4 0',taiga:'M0 4V2M-3 2 0-5 3 2z',jungle:'M-4 2q0-4 2-4 0-3 3-2 3 0 2 3 2 1 1 3z',ice:'M-5 0h4M1 2h4'},
 plain:{mountain:'M-4 3 0-3 4 3',desert:'M-3 0h.6M1 2h.6M2-2h.6',taiga:'M-2 3 0-4 2 3z',jungle:'M-2 0a2 2 0 1 0 4 0 2 2 0 0 0-4 0',ice:'M-4 0h8'}}
const glyphs=Object.fromEntries(Object.entries(marks).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).map(([n,d])=>[n,new Path2D(d)]))]))
const ring=[44,58,74,92].flatMap(r=>[200,340,160,20,270,230,310,130,50,180,0,90].map(a=>[r*Math.cos(a*Math.PI/180),r*Math.sin(a*Math.PI/180)]))
const alive=(y,from=0,to=9999)=>y>=from&&y<=to
// 每个视野：中心经度、中心纬度、经度跨度、纵向跨度（像素比例按 1.33 拉伸前）
const presets={全球:[10,-10,372],日本:[137,36,21,14],中国:[107,32,50,33],欧洲:[11,56,72,60],亚洲:[94,33,146,84],非洲:[15,1,78,106],北美洲:[-96,41,122,80],南美洲:[-57,-19,64,86],大洋洲:[163,-13,104,98],南极洲:[-36,-79,110,36]}
const continent={亚洲:'Asia',欧洲:'Europe',非洲:'Africa',北美洲:'North America',南美洲:'South America',大洋洲:'Oceania',南极洲:'Antarctica'}
export default function Atlas({towns,onEnter,still,points,selected,onPick,focus,region,night,year,sleuths,onSleuth,thread}){
 const era=eraOf(year),next=eras[eras.indexOf(era)+1]
 const ref=useRef(),drag=useRef({}),layer=useRef({}),trip=useRef({}),[size,resize]=useState([1000,700]),[cam,set]=useState(null),[hills,raise]=useState(null)
 useLayoutEffect(()=>{let on=true;shade.then(o=>{if(!on||!o)return
 if(!night)return raise(o)
 // 夜里底色深，山影改成浅色细纹
 const n=document.createElement('canvas');n.width=o.width;n.height=o.height;const c=n.getContext('2d');c.drawImage(o,0,0);c.globalCompositeOperation='source-in';c.fillStyle='#e6dccb';c.fillRect(0,0,n.width,n.height);raise(n)});return()=>{on=false}},[night])
 const [w,h]=size,mobile=w<=760,left=mobile?0:Math.max(360,Math.min(w*.3,396)),[cx,mid,span,tall]=presets[region]
 // 手机竖屏上下有富余，欧洲不必为斯瓦尔巴把中心上移那么多
 const cy=mobile&&region==='欧洲'?52.5:mid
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
 useLayoutEffect(()=>{travel();if(thread&&!focus&&points.length>1)return fit(points,true);set(focus?[focus.lng,focus.lat,Math.max(12,(w-left)/17)]:null)},[focus,region,w,thread])
 let groups=[]
 for(let q of [...points].sort((a,b)=>Number(b.place===selected)-Number(a.place===selected))){
 const p={...q,lng:q.lng+360*Math.round((lon-q.lng)/360)}
 const x=ox+p.lng*s,y=oy-p.lat*s*ratio
 // 初始视野里不画落在卡片下或画面外的点，移动地图后照常显示
 if(!cam&&!global&&(x<left||x>w||y<0||y>h))continue
 let g=groups.find(g=>Math.hypot((g.x-x)*.85,(g.y-y)*.72)<(g.items[0].continent!==p.continent?28:s<8?44:37))
 if(g){g.items.push(p);continue}groups.push({x,y,items:[p]})
 }
 // 地名：先放圆点，再依次放国名、线路、海与山、城市，放不下的不标。英文放大后才出现
 const ui=[[w-72,h-190,w,h]].concat(mobile?[[0,0,w,56],[w-150,0,w,110],[0,h-48,w*.65,h]]:[[w-250,h-50,w,h],[w-(isEn?310:230),0,w,88]]),texts=[]
 const boxes=groups.map(g=>[g.x-34,g.y-20,g.x+34,g.y+(s>9?50:36)]).concat(ui)
 // 有街区图的城市，放大后在圆点旁给一个入口：右、左、上等几处里挑最空的
 const doors=[]
 if(s>5)for(const g of groups){const p=g.items.find(q=>towns.includes(q.place));if(!p||g.x<left||g.x>w||g.y<60||g.y>h)continue
 const W=isEn?66:70,H=24,at=[[24,-12],[-24-W,-12],[-W/2,-46],[16,-40],[-16-W,-40],[24,8],[-24-W,8],[-W/2,s>9?52:38]].map(([x,y])=>[g.x+x,g.y+y,g.x+x+W,g.y+y+H])
 // 按压住的面积比较，压住别的圆点最不划算
 const over=(o,q)=>Math.max(0,Math.min(o[2],q[2])-Math.max(o[0],q[0]))*Math.max(0,Math.min(o[3],q[3])-Math.max(o[1],q[1]))
 const busy=o=>(o[0]<left+4||o[2]>w-4||o[1]<4?1e5:0)+boxes.reduce((n,q,i)=>groups[i]===g?n:n+over(o,q),0)+over(o,[g.x-48,g.y+16,g.x+48,g.y+(s>9&&!isEn?50:36)])+groups.reduce((n,q)=>n+20*over(o,[q.x-18,q.y-18,q.x+18,q.y+18]),0),box=at.reduce((a,o)=>busy(o)<busy(a)?o:a)
 boxes.push(box);doors.push({place:p.place,x:box[0],y:box[1],W})}
 // 手机上地方小，先给海名留位，剪影再找空处；下面放地名时会自动跳过已放的
 const nature=only=>{for(const [a,b,zh,en,level,kind] of names.nature)if((!only||kind===only)&&s>[0,3.6,6.5,12,30][level]&&s<[0,30,70,160,999][level])put(a,b,zh,s>8?en:'',kind,12,3,[0,0],en)}
 if(mobile)nature('sea')
 // 名侦探的小剪影站在自己的城市旁边。优先完全空着的位置，挤不下就不画，全景里只在宽屏上画
 const cast=[],wide=g=>{const p=g.items[0];return 4+(isEn?placeName(p.place).length*3.4:(p.place.length+(g.items.length>1?1:0))*6.6)}
 if(!mobile||s>=4)for(const f of sleuths){
 const g=groups.find(g=>g.items.some(q=>q.place===f.place&&q.books.some(b=>b.detective===f.name)));if(!g||g.x<left||g.x>w||g.y<50||g.y>h)continue
 const small=s<4||mobile,W=small?30:40,H=small?33:43,label=isEn?detective(f.name):f.short||f.name.split('·').pop()
 let at
 // 由近到远转着圈找，先连名字一起放；离别的圆点更近的地方不站，免得认错城市
 for(const named of s>=11?[true,false]:[false]){
 const half=Math.max(W/2,named?label.length*(isEn?2.9:5.8):0)
 for(const [i,j] of ring){
 const x=g.x+i*(small?.85:1)+Math.sign(i)*(half-W/2)*.6,y=g.y+j*(small?.85:1),o=[x-half,y-H/2,x+half,y+H/2+(named?14:0)],hit=q=>o[0]<q[2]&&o[2]>q[0]&&o[1]<q[3]&&o[3]>q[1]
 if(o[0]<left+4||o[2]>w-4||o[1]<56||o[3]>h-4||groups.some(q=>q!==g&&Math.hypot(q.x-x,q.y-y)<Math.hypot(g.x-x,g.y-y)))continue
 if(boxes.some((q,n)=>groups[n]?hit([q[0]+17,q[1],q[2]-17,q[1]+36])||hit([groups[n].x-wide(groups[n]),q[1]+36,groups[n].x+wide(groups[n]),q[3]]):hit(q)))continue
 at={x,y,o,named};break}
 if(at)break}
 if(at){boxes.push(at.o);cast.push({...f,...at,W,label})}}
 // 英文版只放英文，full 是无论缩放多少都取得到的英文名
 function put(a,b,zh,en,kind,size=12,gap=3,shift=[0,0],full=en){
 if(isEn){zh=full||zh;en=''}
 const x=ox+(a+360*Math.round((lon-a)/360))*s+shift[0],y=oy-b*s*ratio+shift[1]
 const wide=Math.max(zh.length*size*(isEn?.56:1)*(kind==='big'?1.25:1.05),en?en.length*5.6:0)/2,city=kind==='city',tall=en?30:17
 const box=city?[x-5,y-10,x+wide*2+10,y+(en?20:9)]:[x-wide,y-tall/2,x+wide,y+tall/2]
 if(box[0]<left+4||box[2]>w-4||box[1]<4||box[3]>h-4)return
 if(boxes.some(q=>box[0]-gap<q[2]&&box[2]+gap>q[0]&&box[1]-gap<q[3]&&box[3]+gap>q[1]))return
 boxes.push(box);texts.push({x,y,zh,en,kind,key:kind+zh+a});return true
 }
 for(const [a,b,n,from,to] of labels){const big=n.includes(' ')
 if(alive(year,from,to)&&(!mobile||s>3)&&(s>7||big||s>2&&/帝国|大清|民国|苏联|英属|^俄|^中国$/.test(n)))
 // 国名被圆点压住时往旁边挪一点
 for(const shift of big||s<7?[[0,0]]:[[0,0],[0,-26],[0,26],[52,0],[-52,0],[0,52],[0,-52]])if(put(a,b,n,s>(mobile?9:5)||big&&!mobile&&s>3.4?english[n]:'',big?'big':'state',14,3,shift,english[n]))break}
 // 各地的小画：在原处附近找空位，找不到就不画。位置只看地图上的东西，免得拖动时跳来跳去；碰到界面的先藏起来
 const art=[],grow=mobile?.95:Math.min(1.5,1.2+s/90)
 function stand(a,b,d,zh='',en='',k=grow){
 const x=ox+(a+360*Math.round((lon-a)/360))*s,y=oy-b*s*ratio;if(x<-60||x>w+60||y<-60||y>h+60)return
 // 先带名字找位置，挤不下就只画图
 for(const named of zh&&s>=11?[true,false]:[false]){
 const half=Math.max(16*k,named?(isEn?en.length*2.900:Math.max(zh.length*5.700,en.length*2.700)):0)
 for(const [i,j] of [[0,0],[0,-34],[40,0],[-40,0],[0,36],[36,-30],[-36,-30]]){
 const o=[x+i-half,y+j-13*k,x+i+half,y+j+11*k+(named?isEn?17:30:0)],hit=q=>o[0]<q[2]+2&&o[2]>q[0]-2&&o[1]<q[3]+2&&o[3]>q[1]-2
 if(boxes.some(q=>!ui.includes(q)&&hit(q)))continue
 boxes.push(o)
 if(o[0]<left+4||o[2]>w-4||o[1]<4||o[3]>h-4||ui.some(hit))return
 art.push({x:x+i,y:y+j,k,d});if(named)texts.push({x:x+i,y:y+j+11*k+(isEn?10:16),zh:isEn?en:zh,en:isEn?'':en,kind:'sight',key:'sight'+zh})
 return}}}
 if(s>=4){for(const [a,b,k,zh,en,least,from,to] of sights)if(s>=least&&alive(year,from,to))stand(a,b,drawn[k],zh,en)
 for(const v of icons)if(alive(year,v.from,v.to))stand(v.a,v.b,v.d)}
 if(s>4)for(const r of routes)if(alive(year,r.from,r.to)){const m=r.at.length>>1,[p,q]=[r.at[m-1],r.at[m]];put((p[0]+q[0])/2,(p[1]+q[1])/2,r.name,'','line',11,3,[0,-11],r.en)}
 nature()
 for(const [a,b,zh,en,rank,from,to] of names.cities){if(s<[5,7,10,15,26][rank])break;if(alive(year,from,to))put(a,b,zh,s>20?en:'','city',11,6,[0,0],en)}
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
 // 海深：大陆架、大陆坡、洋盆，一层比一层深
 c.save();c.scale(.1,.1);c.fillStyle=night?'#000':ink;c.globalAlpha=night?.22:.07;for(const p of [shelf,slope,deep])c.fill(p,'evenodd');c.restore()
 // 海岸外的水纹
 if(era.style!=='plain')stroke('land',ink,9,.09)
 stroke('land',ink,4,.13)
 c.fillStyle=land;c.fill(paths.land,'evenodd')
 if(hills){c.globalAlpha=(night?.26:.5)*Math.min(1,70/s);c.drawImage(hills,-180,-90,360,180);c.globalAlpha=1}
 if(s>9&&year>=1990){c.save();c.scale(.01,.01);c.fillStyle=night?'#d9cfc0':ink;c.globalAlpha=night?.16:.26;c.fill(urban,'evenodd');c.restore()}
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
 // 陆地很密，先画成底图，拖动时只平移。全景画整个世界，放大后只画视野内的部分
 const key=[s,ratio,d,night,era.from,year>=1990,year>=1992,!!hills,s<4.5||[w,h]].join()
 const sheet=(W,H,paint)=>{const o=document.createElement('canvas');o.width=Math.ceil(W*d);o.height=Math.ceil(H*d);const q=o.getContext('2d');q.scale(d,d);q.lineCap=q.lineJoin='round';paint(q);return o}
 // 视野越过 180° 经线时，把世界再画一份接上
 const turns=(x0,x1)=>[-360,0,360].filter(a=>(a+180)*s>=x0&&(a-180)*s<=x1)
 if(s<4.5){
 if(layer.current.key!==key)layer.current={key,o:sheet(360*s+40,180*s*ratio+40,q=>{q.translate(180*s+20,90*s*ratio+20);world(q,-1e9,1e9,-1e9,1e9)})}
 c.save();c.setTransform(1,0,0,1,0,0);for(const a of turns(-ox,w-ox))c.drawImage(layer.current.o,Math.round((X(a)-180*s-20)*d),Math.round((oy-90*s*ratio-20)*d));c.restore()
 }else{
 let l=layer.current
 if(l.key!==key||-ox<l.x||w-ox>l.x+l.w||-oy<l.y||h-oy>l.y+l.h){
 // 同一缩放下拖出了底图，说明正在平移，四周多画一圈
 const m=l.key===key?.4:0
 l=layer.current={key,x:-ox-w*m,y:-oy-h*m,w:w*(1+2*m),h:h*(1+2*m)}
 l.o=sheet(l.w,l.h,q=>{q.translate(-l.x,-l.y);for(const a of turns(l.x,l.x+l.w)){q.save();q.translate(a*s,0);world(q,l.x-a*s,l.x+l.w-a*s,l.y,l.y+l.h);q.restore()}})
 }
 c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(l.o,Math.round((l.x+ox)*d),Math.round((l.y+oy)*d));c.restore()
 }
 // 当年已开通的线路
 for(const r of routes)if(alive(year,r.from,r.to))for(const turn of [-360,0,360]){
 const q=r.at.map(([a,b])=>[X(a+turn),Y(b)]);if(q.every(p=>p[0]<0)||q.every(p=>p[0]>w))continue
 const line=()=>{c.beginPath();c.moveTo(...q[0]);if(r.kind==='rail')q.slice(1).forEach(p=>c.lineTo(...p));else{for(let i=1;i<q.length-1;i++)c.quadraticCurveTo(...q[i],(q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2);c.lineTo(...q.at(-1))}c.stroke()}
 c.globalAlpha=r.kind==='rail'?.62:.42;c.lineCap='butt';c.lineWidth=r.kind==='rail'?1.1:1
 c.setLineDash({sail:[2,4],steam:[7,4],rail:[],air:[1,5]}[r.kind]);if(r.kind==='air')c.lineCap='round',c.lineWidth=1.6
 line();if(r.kind==='rail'){c.lineWidth=5;c.setLineDash([1,6]);line()}c.setLineDash([])
 }
 // 小图与各地的小画
 c.lineCap='round';c.strokeStyle=ink;c.fillStyle=night?'#222':land
 for(const o of art){c.save();c.globalAlpha=.92;c.translate(o.x,o.y);c.scale(o.k,o.k);c.lineWidth=1.15/o.k;c.stroke(o.d);c.restore()}
 if(s<4)for(const v of icons)if(alive(year,v.from,v.to))for(const turn of [-360,0,360]){const x=X(v.a+turn),y=Y(v.b),k=1
 if(x<left+16||x>w-16||y<70||y>h-20||groups.some(g=>Math.abs(g.x-x)<46&&Math.abs(g.y-y)<44))continue
 c.save();c.globalAlpha=.72;c.translate(x,y);c.scale(k,k);c.lineWidth=1.1/k;c.stroke(v.d);c.restore()}
 if(year<1870){const x=X(-32),y=Y(-6);c.globalAlpha=.7;c.lineWidth=1;c.beginPath();c.arc(x,y,13,0,7);for(let i=0;i<8;i++){const r=i*Math.PI/4,k=i%2?8:17,e=.32;c.moveTo(x+Math.cos(r-e)*4,y+Math.sin(r-e)*4);c.lineTo(x+Math.cos(r)*k,y+Math.sin(r)*k);c.lineTo(x+Math.cos(r+e)*4,y+Math.sin(r+e)*4)}c.stroke()}
 c.globalAlpha=1
 if(from)t.run=glide(canvas,from.shot,from.view,view)
 },[w,h,s,ox,oy,night,ratio,year,points.length,hills])
 // 缩放到能同时看见圆点内全部地点
 function fit(items,all=false){
 travel()
 const xs=items.map(q=>q.lng),ys=items.map(q=>q.lat),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys)
 set([(x0+x1)/2,(y0+y1)/2,Math.min(all?60:225,Math.max(all?w/490:s*1.5,Math.min((w-left)*(all?.72:.6)/Math.max(.01,x1-x0),h*(all?.58:.5)/ratio/Math.max(.01,y1-y0))))])
 }
 function down(e){halt();e.currentTarget.setPointerCapture(e.pointerId);drag.current[e.pointerId]=[e.clientX,e.clientY]}
 function move(e){let old=drag.current[e.pointerId];if(!old)return
 const [x,y]=old,other=Object.values(drag.current).find(a=>a!==old)
 if(other)zoom(Math.hypot(other[0]-e.clientX,other[1]-e.clientY)/Math.max(1,Math.hypot(other[0]-x,other[1]-y)))
 else set([Math.max(-180,Math.min(180,lon-(e.clientX-x)/s)),Math.min(85,Math.max(-90,lat+(e.clientY-y)/s/ratio)),s])
 drag.current[e.pointerId]=[e.clientX,e.clientY]}
 return <div className="atlas" data-era={era.from} style={night?undefined:{'--sea':era.sea}} onWheel={e=>{halt();zoom(e.deltaY<0?1.22:.82,e.clientX,e.clientY-ref.current.getBoundingClientRect().top)}}>
 <canvas ref={ref} onPointerDown={down} onPointerMove={move} onLostPointerCapture={e=>delete drag.current[e.pointerId]} onDoubleClick={e=>{travel();zoom(2,e.clientX,e.nativeEvent.offsetY)}}/>
 <Life {...{ox,oy,s,ratio,w,h,left,year,night,still}}/>
 {thread&&groups.length>1&&<Threads at={groups} name={thread} still={still}/>}
 {texts.map(t=><span key={t.key} className={'geo '+t.kind} style={{left:t.x,top:t.y}}>{t.zh}{t.en&&<i lang="en">{t.en}</i>}</span>)}
 <div className="era">{isEn?era.en:<>{era.name}<i lang="en">{era.en}</i></>}<small>{next?tr(`${era.from}–${next.from-1} 年的地图`,`Map of ${era.from}–${next.from-1}`):tr(`${era.from} 年至今的地图`,`Map since ${era.from}`)}</small></div>
 {groups.map(({x,y,items})=>{let p=items[0],active=p.place===selected,count=new Set(items.flatMap(q=>q.books.map(b=>b.id))).size
 return <button key={p.place} aria-label={items.map(q=>placeName(q.place)).join(tr('、',', '))+' · '+count+tr(' 部',count>1?' works':' work')} className={'pin '+(thread&&groups.length>1?'tacked ':'')+(p.continent==='南极洲'?'voyage ':'')+(active?'chosen':'')} style={{left:x,top:y}} title={items.map(q=>placeName(q.place)).join(tr('、',', '))} onClick={()=>{onPick(p,items);if(items.length>1)fit(items)}}><span>{count}</span><em>{isEn?(items.length>1&&!active&&s<5&&items.length>=3?continent[p.continent]:placeName(p.place)+(items.length>1?' +'+(items.length-1):'')):items.length>1?(!active&&s<5&&items.length>=3?p.continent:p.place+'等'):p.place}{!isEn&&s>9&&p.en&&<i lang="en">{p.en}</i>}</em></button>})}
 {cast.map(o=><button key={o.name} className={'sleuth'+(thread===o.name?' on':'')} data-name={o.name} style={{left:o.x,top:o.y,width:o.W}} title={detective(o.name)} aria-label={tr('侦探：','Detective: ')+detective(o.name)} onClick={()=>onSleuth(o.name)}><Figure of={o.figure}/>{o.named&&<i>{o.label}</i>}</button>)}
 {doors.map(o=><button key={o.place} className="door" data-place={o.place} style={{left:o.x,top:o.y,width:o.W}} title={tr('打开'+o.place+'街区图',placeName(o.place)+' street map')} aria-label={tr('打开'+o.place+'街区图',placeName(o.place)+' street map')} onClick={()=>onEnter(o.place)}><MapIcon/>{tr('街区图','Streets')}</button>)}
 <div className="zoom"><button title={tr('放大','Zoom in')} onClick={()=>{travel();zoom(1.65)}}><Plus/></button><button title={tr('缩小','Zoom out')} onClick={()=>{travel();zoom(.61)}}><Minus/></button><button title={tr('复位','Reset view')} onClick={()=>{travel();set(null)}}><LocateFixed/></button></div>
 </div>
}