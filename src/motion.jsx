// 转场：卡片换书、面板进退、地图推拉。系统开启“减少动态效果”时全部直接切换。
import React,{useLayoutEffect,useRef} from 'react'

export const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
const ease='cubic-bezier(.22,.8,.3,1)'
const slide=(el,from,duration=260,delay=0)=>el.animate([{opacity:0,translate:from},{opacity:1,translate:'0 0'}],{duration,delay,easing:ease,fill:'backwards'})

// 点开一行时记下小插画的位置，好让它长成详情页的大图
let origin
addEventListener('click',e=>{const art=e.target.closest?.('section .result,section .topic')?.querySelector('.art');origin=art&&{box:art.getBoundingClientRect(),at:performance.now()}},true)

// 换书的方向：1 下一案，-1 上一案，0 从地图或别处点来
export const step={d:0}
export function useCard(ref,id){
 const last=useRef({})
 useLayoutEffect(()=>{
 const el=ref.current,card=el?.querySelector('article'),old=last.current;if(!card){last.current={};return}
 const from=old.run?.playState==='running'?el.offsetHeight:old.h;old.run?.cancel()
 const to=el.offsetHeight,art=card.querySelector('.art'),scene=art.dataset.scene,now=last.current={h:to,scene},d=step.d;step.d=0
 if(!from||calm())return
 if(from!==to){
 const time={duration:300,easing:ease}
 now.run=el.animate([{height:from+'px',overflow:'hidden'},{height:to+'px',overflow:'hidden'}],time)
 card.querySelector('.primary').animate([{translate:`0 ${from-to}px`},{translate:'0 0'}],time)
 }
 // 两部作品用同一张插画时，画面留在原处
 const parts=[...card.children].filter(x=>!x.matches('.primary')&&(x!==art||old.scene!==scene))
 parts.forEach((x,i)=>slide(x,d?d*22+'px 0':'0 8px',260,i*22))
 },[id])
 useLayoutEffect(()=>{const x=last.current;if(x.h&&x.run?.playState!=='running'&&ref.current)x.h=ref.current.offsetHeight})
}

// key 是当前这一页，depth 是层级：列表 0、专题 1、作品 2。返回时回到原来的滚动位置。
export function usePanel(ref,key,depth){
 const last=useRef({}),spots=useRef({})
 useLayoutEffect(()=>{
 const el=ref.current,old=last.current;last.current={key,depth}
 if(!key){spots.current={};return}
 const back=!!old.key&&depth<old.depth
 if(back)el.scrollTop=spots.current[key]||0;else delete spots.current[key]
 if(calm())return
 if(!old.key){slide(el,'56px 0',300);return}
 const art=!back&&origin&&performance.now()-origin.at<400&&el.querySelector('.art')
 for(const x of el.children)if(!x.matches('.bar')&&x!==art)slide(x,(back?-26:26)+'px 0')
 if(art){const a=origin.box,b=art.getBoundingClientRect()
 art.animate([{transformOrigin:'0 0',transform:`translate(${a.x-b.x}px,${a.y-b.y}px) scale(${a.width/b.width})`},{transformOrigin:'0 0',transform:'none'}],{duration:340,easing:ease})}
 },[key])
 return{onScroll:e=>{spots.current[key]=e.currentTarget.scrollTop},forget:()=>{spots.current={}}}
}

// 遮罩：淡入；关闭时留一个不可点的影子滑出去
export function Shade({close,children}){
 const ref=useRef()
 useLayoutEffect(()=>{
 const el=ref.current;if(!calm())el.animate([{backgroundColor:'transparent'},{}],{duration:240})
 return()=>{
 if(calm()||!el.parentNode)return
 const ghost=el.cloneNode(true),time={duration:200,easing:'ease-in',fill:'forwards'},top=el.querySelector('section').scrollTop
 ghost.inert=true;ghost.setAttribute('aria-hidden','true');ghost.style.pointerEvents='none';el.parentNode.append(ghost)
 const page=ghost.querySelector('section');page.scrollTop=top
 page.animate([{},{opacity:0,translate:'56px 0'}],time);ghost.animate([{},{backgroundColor:'transparent'}],time).finished.finally(()=>ghost.remove())
 }},[])
 return <div className="shade" ref={ref} onMouseDown={e=>{if(e.target===e.currentTarget)close()}}>{children}</div>
}

// 地图镜头：旧画面与新画面沿同一条路径推拉，旧的在上面淡出，圆点贴着陆地走。
// a、b 是前后两个视野 {ox,oy,sx,sy}，屏幕坐标 = 原点 + 经纬度 × 比例。
export function glide(canvas,shot,a,b){
 const N=20,axis=(o0,s0,o1,s1)=>{
 const k=s1/s0,shift=o1-o0*k
 // 从旧画面看，t 时刻的缩放与平移；k≠1 时绕不动点缩放
 return Math.abs(k-1)<1e-3?t=>[1,shift*t]:t=>[k**t,shift/(1-k)*(1-k**t)]
 }
 const X=axis(a.ox,a.sx,b.ox,b.sx),Y=axis(a.oy,a.sy,b.oy,b.sy),[kx,tx]=X(1),[ky,ty]=Y(1)
 const frames=Array.from({length:N+1},(_,i)=>{const p=i/N,t=p<.5?4*p**3:1-(2-2*p)**3/2,[sx,x]=X(t),[sy,y]=Y(t),nx=sx/kx,ny=sy/ky
 return{old:[sx,sy,x,y],now:[nx,ny,x-tx*nx,y-ty*ny],p}})
 // 推近时等新画面铺满再淡出旧的，拉远时旧画面先淡掉，免得露出方形的边
 const [start,end]=kx>1.1?[.66,.95]:kx<.9?[0,.4]:[.3,.7]
 const time={duration:560},css=([sx,sy,x,y])=>`matrix(${sx},0,0,${sy},${x},${y})`
 canvas.after(shot)
 const runs=[canvas.animate(frames.map(f=>({transformOrigin:'0 0',transform:css(f.now)})),time),
 shot.animate(frames.map(f=>({transformOrigin:'0 0',transform:css(f.old),opacity:Math.max(0,Math.min(1,(end-f.p)/(end-start)))})),time)]
 for(const el of canvas.parentNode.querySelectorAll('.pin,.geo,.door')){
 const x=parseFloat(el.style.left),y=parseFloat(el.style.top)
 runs.push(el.animate(frames.map(f=>({translate:`${f.now[0]*x+f.now[2]-x}px ${f.now[1]*y+f.now[3]-y}px`})),time))
 runs.push(el.animate([{opacity:0},{opacity:0,offset:.25},{}],time))
 }
 shot.run=runs[1] // 同一张旧画面可能被下一次推拉接着用，只由最后一次收走
 runs[1].finished.catch(()=>{}).then(()=>{if(shot.run===runs[1])shot.remove()})
 return{stop:()=>runs.forEach(r=>r.cancel())}
}
