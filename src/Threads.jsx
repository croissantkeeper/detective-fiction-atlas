// 线索板上的红线：把一位作家或侦探去过的地点就近连起来，不表示先后。线头落在各圆点上，略微下垂。
import React,{useLayoutEffect,useRef} from 'react'
import {calm} from './motion'
// 每次把离已连部分最近的一处接上，线最短，也不会来回交叉
export function link(at){
 const [first,...rest]=at,done=first?[first]:[],out=[]
 while(rest.length){
 let best
 for(const a of done)for(const b of rest){const d=Math.hypot(a.x-b.x,a.y-b.y);if(!best||d<best.d)best={a,b,d}}
 out.push(best);done.push(best.b);rest.splice(rest.indexOf(best.b),1)}
 return out
}
export default function Threads({at,name,still}){
 const ref=useRef()
 // 换了人才重新牵线，拖动和缩放时跟着地图走
 useLayoutEffect(()=>{if(calm()||still)return
 const all=[...ref.current.querySelectorAll('.thread')],step=Math.min(160,1300/all.length)
 all.forEach((o,i)=>o.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:420,delay:620+i*step,easing:'cubic-bezier(.3,.6,.3,1)',fill:'backwards'}))},[name])
 return <svg className="threads" ref={ref} aria-hidden="true">{link(at).map(({a,b,d},i)=>{const p=`M${a.x} ${a.y}Q${(a.x+b.x)/2} ${(a.y+b.y)/2+Math.min(46,d*.13)} ${b.x} ${b.y}`
 return <g key={i}><path className="cast" d={p}/><path className="thread" pathLength="1" d={p}/></g>})}</svg>
}
