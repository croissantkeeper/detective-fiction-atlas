// 界面语言。第一次进来先选，记在浏览器里；换语言时重新载入网页。网址带 ?lang=en 时以网址为准。
const KEY='mysteryLang',ok=x=>['zh','en'].includes(x)?x:null
const read=()=>{const x=ok(new URLSearchParams(location.search).get('lang'));if(x)return x;try{return ok(localStorage[KEY])}catch{return null}}
export const chosen=read(),en=chosen==='en'
export const tr=(zh,text)=>en?text:zh
document.documentElement.lang=en?'en':'zh-CN'
if(en)document.title='Detective Fiction Atlas'
export function setLang(x){
 let kept=false;try{localStorage[KEY]=x;kept=true}catch{}
 if(kept&&x===(chosen||'zh')&&!location.search.includes('lang='))return
 const u=new URL(location.href);kept?u.searchParams.delete('lang'):u.searchParams.set('lang',x)
 u.href===location.href?location.reload():(history.replaceState(null,'',u),location.reload())
}
