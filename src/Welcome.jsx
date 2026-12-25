// 第一次打开时的功能简介。看过后记在浏览器里，不再自动弹出；「地图说明」和手机目录里可以重新打开。
import React,{useLayoutEffect,useRef} from 'react'
import{Compass,Search,Layers,BookMarked,CalendarDays} from 'lucide-react'
import {En} from './English'
import {calm} from './motion'
const KEY='mysteryWelcome'
// 从书房链接进来的先处理链接，简介留到下次
export const fresh=()=>{try{return !localStorage[KEY]&&!location.hash.startsWith('#shelf=')}catch{return false}}
const seen=()=>{try{localStorage[KEY]='1'}catch{}}
const items=[
 [Compass,'看地图','Map','拖动平移，滚轮或双指缩放。圆点是故事发生的地方，数字是作品数，点开就能翻看。'],
 [CalendarDays,'换年代','Timeline','拖动底部的时间轴，地图会换成那个年代的样子，只留下当时已出版的作品。'],
 [Search,'找作品','Search','按书名、作家、侦探或线索检索，也能按风格、经典套路和舞台筛选。'],
 [Layers,'逛专题','Topics','暴风雪山庄、密室这类主题，有导读和推荐书单，可以整组放到地图上看。'],
 [BookMarked,'存书房','My Study','标记想读和已读，写几句笔记。内容只存在你的浏览器里，可以导出备份。']]
export default function Welcome({close}){
 const ref=useRef()
 useLayoutEffect(()=>{const el=ref.current;el.showModal();if(!calm())el.animate([{opacity:0,translate:'0 14px'},{opacity:1,translate:'0 0'}],{duration:300,easing:'cubic-bezier(.22,.8,.3,1)'})},[])
 const shut=()=>ref.current.close()
 return <dialog className="welcome" ref={ref} aria-labelledby="welcome" onClose={()=>{seen();close()}} onKeyDown={e=>e.stopPropagation()} onClick={e=>{if(e.target===e.currentTarget)shut()}}><div>
 <h2 id="welcome">在地图上读推理小说<En>Detective Fiction Atlas</En></h2>
 <ul>{items.map(([I,name,en,text])=><li key={name}><I/><div><strong>{name}<En>{en}</En></strong><p>{text}</p></div></li>)}</ul>
 <button className="primary" autoFocus onClick={shut}>开始探索</button>
 <small>想再看时，点地图角落的「地图 … 部」，里面可以重新打开。</small>
 </div></dialog>
}
