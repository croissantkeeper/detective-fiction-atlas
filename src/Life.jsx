// 地图上慢慢动的一层：沿当年线路走的火车、船和飞机，夜里的城市灯火。
// 单独一张画布，不重画底图。关掉动效或系统要求减少动态效果时，只画一幅静止的。
import React,{useRef,useLayoutEffect} from 'react'
import {routes,movers} from './eras'
import names from './gazetteer.json'
import {calm} from './motion'
const alive=(y,from=0,to=9999)=>y>=from&&y<=(to||9999)
const shape=Object.fromEntries(Object.entries(movers).map(([k,d])=>[k,new Path2D(d)]))
// 线路先在经纬度里取成折线，弯法与底图上的线一致
const tracks=routes.map(r=>{
 if(r.kind==='rail')return r.at
 const q=r.at,out=[q[0]];let from=q[0]
 for(let i=1;i<q.length-1;i++){const to=[(q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2]
 for(let n=1;n<=8;n++){const t=n/8,u=1-t;out.push([0,1].map(k=>u*u*from[k]+2*u*t*q[i][k]+t*t*to[k]))}from=to}
 out.push(q.at(-1));return out})
const noise=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)}
const speed={sail:5,steam:7,rail:13,air:20}
export default function Life({ox,oy,s,ratio,w,h,left,year,night,still}){
 const ref=useRef(),now=useRef({}),state=useRef(tracks.map((_,i)=>({u:.15+noise(i+3)*.7,d:noise(i+40)>.5?1:-1}))),last=useRef({})
 now.current={ox,oy,s,ratio,w,h,left,year,night}
 function draw(time,dt){
 const {ox,oy,s,ratio,w,h,left,year,night}=now.current,canvas=ref.current,d=Math.min(2,devicePixelRatio||1)
 if(!canvas)return
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
 const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);c.lineCap=c.lineJoin='round'
 if(night){
 const cap=s<4?1:s<10?2:s<24?3:4
 names.cities.forEach(([a,b,,,rank,from,to],i)=>{
 if(rank>cap||!alive(year,from,to))return
 const x=ox+(a+360*Math.round(((w/2-ox)/s-a)/360))*s,y=oy-b*s*ratio;if(x<left||x>w||y<0||y>h)return
 const n=s<4?2:Math.max(2,9-rank*2),r=Math.min(24,3+s*.5)
 c.fillStyle='#ffce85';c.globalAlpha=.07;c.beginPath();c.arc(x,y,r*.9,0,7);c.fill()
 for(let k=0;k<n;k++){const p=i*13+k,q=noise(p)*6.283,e=r*noise(p+.5)**1.3
 // 大多长明，少数慢慢明灭
 c.globalAlpha=noise(p+.2)>.35?.62:.4+.35*Math.sin(time/1000*(.5+noise(p+.7))+p)
 c.beginPath();c.arc(x+Math.cos(q)*e,y+Math.sin(q)*e*.8,.7+noise(p+.9)*.7,0,7);c.fill()}})
 }
 const ink=night?'#d8d0c4':'#4d5a60',body=night?'#2d2c2a':'#fffefa',k=s<4?.78:s<12?.86:.95
 routes.forEach((r,i)=>{
 if(!alive(year,r.from,r.to))return
 const at=tracks[i],turn=360*Math.round(((w/2-ox)/s-(at[0][0]+at.at(-1)[0])/2)/360),p=at.map(([a,b])=>[ox+(a+turn)*s,oy-b*s*ratio]),sum=[0]
 for(let n=1;n<p.length;n++)sum.push(sum[n-1]+Math.hypot(p[n][0]-p[n-1][0],p[n][1]-p[n-1][1]))
 const all=sum.at(-1),m=state.current[i];if(all<46)return
 m.u+=m.d*dt/1000*speed[r.kind]/all;if(m.u>1)m.u=1,m.d=-1;if(m.u<0)m.u=0,m.d=1
 const spot=g=>{g=Math.max(0,Math.min(all,g));let n=1;while(n<p.length-1&&sum[n]<g)n++;const f=(g-sum[n-1])/(sum[n]-sum[n-1]||1);return [p[n-1][0]+(p[n][0]-p[n-1][0])*f,p[n-1][1]+(p[n][1]-p[n-1][1])*f,Math.atan2(p[n][1]-p[n-1][1],p[n][0]-p[n-1][0])]}
 const g=m.u*all,[x,y,turned]=spot(g);if(x<left-20||x>w+20||y<-20||y>h+20)return
 // 到站前淡出，掉头后再出现
 c.globalAlpha=Math.min(1,Math.min(g,all-g)/24)*.95;c.strokeStyle=ink
 if(r.kind==='rail'){
 for(let n=0;n<4;n++){const [x,y,e]=spot(g-m.d*n*7.4*k);c.save();c.translate(x,y);c.rotate(e);c.scale(k,k);c.beginPath();c.roundRect(-3.2,-2.3,6.400,4.600,1.300);c.fillStyle=n?ink:'#e05037';c.fill();c.restore()}
 return}
 const kind=r.kind==='air'?'plane':r.kind==='sail'?'sail':year<1930?'steam':'liner',heading=turned+(m.d<0?Math.PI:0),back=Math.cos(heading)<0
 c.save();c.translate(x,y)
 if(kind==='plane'){c.rotate(heading);c.scale(k*.75,back?-k*.75:k*.75)}
 else{c.translate(0,Math.sin(time/900+i)*1.1);c.rotate(Math.sin(time/1300+i)*.05);c.scale(back?-k*.8:k*.8,k*.8)}
 c.lineWidth=1.5;c.fillStyle=body;c.fill(shape[kind]);c.stroke(shape[kind]);c.restore()})
 c.globalAlpha=1
 }
 useLayoutEffect(()=>{
 draw(performance.now(),0)
 // 缩放和换区域时底图在推镜头，这一层先隐去，停稳了再出来；拖动时跟着走
 const o=last.current;last.current={s,w,h,x:(w/2-ox)/s,y:(h/2-oy)/s}
 if(o.s&&!calm()&&(o.s!==s||Math.hypot(o.x-last.current.x,o.y-last.current.y)*s>w/4))ref.current.animate([{opacity:0},{opacity:0,offset:.65},{opacity:1}],900)
 },[ox,oy,s,ratio,w,h,left,year,night])
 useLayoutEffect(()=>{
 if(still||calm())return
 let run,at=performance.now()
 const step=t=>{run=requestAnimationFrame(step);const dt=t-at;if(dt<40)return;at=t;if(!document.querySelector('.shade'))draw(t,Math.min(dt,100))}
 run=requestAnimationFrame(step);return()=>cancelAnimationFrame(run)},[still])
 return <canvas ref={ref} className="life" aria-hidden="true"/>
}
