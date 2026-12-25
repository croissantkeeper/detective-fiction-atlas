// 第一次进来先选语言。选中文就地继续，选英文会换成英文版重新载入。
import React,{useLayoutEffect,useRef} from 'react'
import {setLang} from './lang'
export default function Language({close}){
 const ref=useRef()
 useLayoutEffect(()=>{ref.current.showModal()},[])
 const choose=x=>{setLang(x);if(x==='zh')close()}
 return <dialog className="welcome language" ref={ref} aria-label="选择语言 Choose a language" onCancel={e=>{e.preventDefault();choose('zh')}} onKeyDown={e=>e.stopPropagation()}><div>
 <h2>推理小说地图<i lang="en">Detective Fiction Atlas</i></h2>
 <div><button autoFocus lang="zh-CN" onClick={()=>choose('zh')}>中文</button><button lang="en" onClick={()=>choose('en')}>English</button></div>
 <small>之后可以在右上角切换 · <span lang="en">You can switch at the top right later</span></small>
 </div></dialog>
}
