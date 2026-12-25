import React,{useEffect,useRef,useState} from 'react'
import{createRoot} from 'react-dom/client'
import{Globe2,BookOpen,Bookmark,ChevronLeft,ChevronRight,ArrowRight,Search,X,Moon,Sun,Dices,SlidersHorizontal,MapPin,Check,ExternalLink,Library,CalendarDays,Menu,Info,Layers,Feather,Castle,BookMarked,Fingerprint,KeyRound,TrainFront,UserSearch} from 'lucide-react'
import Atlas from './Map'
import books from './books.json'
import{matchBook,matchAuthor} from './search'
import {facets,passes,terms} from './facets'
import * as shelfStore from './store'
import Shelf from './Shelf'
import topics from './topics.json'
import {TopicList,Topic} from './Topics'
import {Shade,useCard,usePanel,step} from './motion'
import Ridge from './Ridge'
import River,{Waves,bend} from './River'
import Welcome,{fresh} from './Welcome'
import {En,latin} from './English'
import './style.css'
const authors=[...new Set(books.map(b=>b.author))],regions=['全球','日本','中国','欧洲'],continents=['亚洲','欧洲','非洲','北美洲','南美洲','大洋洲','南极洲'],tabs=['地图探索','专题','作家档案','虚构之地','我的书房']
const tabNames={地图探索:'Map',专题:'Topics',作家档案:'Authors',虚构之地:'Imagined Places',我的书房:'My Study',检索书库:'Search',地图筛选:'Map Filters',地图说明:'About the Map',目录:'Menu'}
const areaNames={全球:'World',日本:'Japan',中国:'China',亚洲:'Asia',欧洲:'Europe',非洲:'Africa',北美洲:'North America',南美洲:'South America',大洋洲:'Oceania',南极洲:'Antarctica'},groupNames={风格:'Style',经典套路:'Classic Tropes',舞台:'Setting',主角:'Protagonist',年代:'Period'}
const tabIcons={地图探索:Globe2,专题:Layers,作家档案:Feather,虚构之地:Castle,我的书房:BookMarked},groupIcons={风格:Fingerprint,经典套路:KeyRound,舞台:TrainFront,主角:UserSearch,年代:CalendarDays}
const Icon=({of})=>of?React.createElement(of):null
const find=id=>books.find(b=>b.id===id)
const known=id=>!!find(id),last=shelfStore.view()
import Art from './Art'
function App(){
const [hello,greet]=useState(fresh)
const [store,save]=useState(()=>shelfStore.load(known)),[night,toggle]=useState(!!last.night),[panel,show]=useState(''),[detail,open]=useState(null),[query,search]=useState(''),[region,area]=useState([...regions,...continents].includes(last.region)?last.region:'全球'),[choice,choose]=useState(find(last.id)||find(32)),[author,who]=useState(''),[until,when]=useState(2025),[include,extra]=useState(false),[focus,fly]=useState(null),[group,pick]=useState(null),[city,locate]=useState(''),[warning,warn]=useState(''),[mine,only]=useState(false),[topic,follow]=useState(null),[reading,study]=useState(null),[picked,filter]=useState({}),[order,sort]=useState('默认'),[limit,more]=useState(60),[gift,receive]=useState(()=>shelfStore.fromLink(known))
function update(x){save(x);if(!shelfStore.keep(x))warn('浏览器未允许保存，标记仅本次有效')}
const drop=()=>{receive(null);history.replaceState(null,'',location.pathname+location.search)}
function mark(b,type,value){
 const now=shelfStore.load(known),x={...store,...now},one={...x[b.id],[type]:type==='note'?value:!x[b.id]?.[type]}
 if(type==='done'&&one.done)one.want=false
 for(const k of ['want','done','note'])if(!one[k])delete one[k]
 if(Object.keys(one).length)x[b.id]=one;else delete x[b.id]
 update(x);if(type==='want'&&one.want&&!Object.keys(store).length)warn('已放进我的书房，下次打开还在。')}
const inRegion=x=>region==='全球'||x.continent===region||x.region===region
const chosen=topic&&new Set(topic.books.map(x=>x.id))
const available=books.filter(x=>chosen?chosen.has(x.id):inRegion(x)&&(!author||author===x.author)&&(!mine||store[x.id])&&passes(x,picked)&&x.year<=until)
const points=[]
for(const b of available)for(const s of b.scenes){
 if(s.lng==null||(!include&&!['原著','出版方'].includes(s.grade)))continue
 let p=points.find(x=>x.place===s.place)
 if(!p){p={...s,continent:b.continent,books:[]};points.push(p)}if(!p.books.includes(b))p.books.push(b)}
const pool=[...new Set(points.flatMap(p=>p.books))],list=group?.books.filter(b=>pool.includes(b))||pool,b=list.includes(choice)?choice:list[0],pin=points.find(p=>p.place===city&&p.books.includes(b))||points.find(p=>p.books.includes(b))
const here=b?.scenes.find(s=>s.place===pin.place&&(include||['原著','出版方'].includes(s.grade)))
function reset(r='全球'){area(r);only(false);follow(null);filter({});fly(null);pick(null);who('');when(2025);extra(false);choose(find(r==='日本'?3:r==='中国'?20:r==='大洋洲'?417:r==='南美洲'?409:r==='北美洲'?424:32));locate('')}
function select(x,random=false){choose(x);if(group&&!random)return;const p=points.find(p=>p.books.includes(x));locate(p?.place);if(p&&(random||p.place!==city))fly({...p})}
function go(x,s){reset();extra(!['原著','出版方'].includes(s.grade));choose(x);locate(s.place);fly({...s});show('');open(null)}
const aside=useRef(),page=useRef(),pageKey=detail?'作品'+detail.id:panel&&panel+(panel==='专题'&&reading?reading.id:'')
useCard(aside,b?.id)
const scroll=usePanel(page,pageKey,detail?2:panel==='专题'&&reading?1:0)
function nav(x){scroll.forget();show(x);search('');open(null);study(null);more(60);warn('')}
function tour(t){reset(t.region);follow(t);const x=t.books.map(x=>find(x.id)).find(x=>x.scenes.some(s=>s.lng!=null&&['原著','出版方'].includes(s.grade)));choose(x);show('');study(null)}
useEffect(()=>shelfStore.keepView({night,region:topic?'全球':region,id:choice?.id}),[night,region,choice,topic])
useEffect(()=>{const sync=e=>{if(e.key==='mystery')save(shelfStore.load(known))};const open=()=>receive(shelfStore.fromLink(known));window.addEventListener('storage',sync);window.addEventListener('hashchange',open);return()=>{window.removeEventListener('storage',sync);window.removeEventListener('hashchange',open)}},[])
useEffect(()=>{function key(e){if(e.key==='Escape')detail?open(null):show('');if(e.key==='/'&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){e.preventDefault();nav('检索书库')}}window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[detail])
const shelf=region+'书目'
let filtered=(panel===shelf?available:books).filter(x=>matchBook(x,query)&&(panel!=='虚构之地'||x.scenes.some(s=>['小说场景','代称'].includes(s.kind))))
const searching=panel==='检索书库',matched=filtered
if(searching)filtered=filtered.filter(x=>passes(x,picked))
if(order!=='默认')filtered=[...filtered].sort((a,b)=>order==='最早'?a.year-b.year:b.year-a.year)
const tally=(g,n)=>matched.filter(x=>passes(x,picked,g)&&facets[g][n](x)).length
const toggleFacet=(g,n)=>{more(60);pick(null);filter({...picked,[g]:picked[g]?.includes(n)?picked[g].filter(x=>x!==n):[...picked[g]||[],n]})}
const used=Object.entries(picked).flatMap(([g,a])=>a.map(n=>[g,n]))
function results(rows){return rows.length?<>{rows.slice(0,limit).map(x=><button className="result" key={x.id} onClick={()=>open(x)}><Art b={x}/><div><strong>{x.title}</strong><En>{x.en}</En><small>{x.author} · {x.year}</small><small>{x.scenes.map(s=>s.place).join(' / ')} {store[x.id]?.done?' · 已读':store[x.id]?.want?' · 想读':''}</small></div><ChevronRight/></button>)}{rows.length>limit&&<button className="more" onClick={()=>more(limit+60)}>再看 {Math.min(60,rows.length-limit)} 部</button>}</>:<p>没有符合的作品，换个线索或减少筛选试试。</p>}
const filters=<div className="filters">{Object.entries(facets).map(([g,items])=><details key={g} open={!!picked[g]?.length||g==='风格'||g==='经典套路'}><summary><Icon of={groupIcons[g]}/>{g}<En>{groupNames[g]}</En>{picked[g]?.length?' · 已选 '+picked[g].length:''}</summary><div className="chips">{Object.keys(items).map(n=>{const c=tally(g,n),on=!!picked[g]?.includes(n);return (c>0||on)&&<button key={n} aria-pressed={on} className={on?'sel':''} onClick={()=>toggleFacet(g,n)}>{n}<En>{terms[n]}</En> <small>{c}</small></button>})}</div></details>)}{used.length>0&&<button className="back" onClick={()=>filter({})}><X/>清除 {used.length} 项筛选</button>}</div>
return <div className={'app '+(night?'night':'')}>
<header><Ridge/><button className="logo" onClick={()=>{reset();nav('')}}><span><Search/></span>推理小说地图<small>Detective Fiction Atlas</small></button>
<nav>{tabs.map((t,i)=><button key={t} className={(panel||tabs[0])===t?'active':''} onClick={()=>i?nav(t):nav('')}><Icon of={tabIcons[t]}/><span>{t}<En>{tabNames[t]}</En></span>{t==='我的书房'&&Object.keys(store).length>0&&<sup>{Object.keys(store).length}</sup>}</button>)}</nav>
<button aria-label="检索书库" className="search" onClick={()=>nav('检索书库')}><Search/><span>搜索作品、作家、线索</span><kbd>/</kbd></button>
<button title="切换明暗" onClick={()=>toggle(!night)}>{night?<Sun/>:<Moon/>}</button><button aria-label="目录" className="mobile" onClick={()=>nav('目录')}><Menu/></button></header>
<main>
<Atlas {...{points,selected:pin?.place,region,night,focus,year:topic&&until===2025?topic.year:until}} onPick={(p,items)=>{pick({books:[...new Set(items.flatMap(q=>q.books))],name:items.length>1?p.place+'等 '+items.length+' 地':''});choose(p.books[0]);locate(p.place)}}/>
<div className="tools"><div>{regions.map((r,i)=><button key={r} className={region===r?'sel':''} onClick={()=>reset(r)}>{i===0&&<Globe2/>}<span>{r}<En>{areaNames[r]}</En></span></button>)}
<label className={'continents '+(continents.includes(region)&&region!=='欧洲'?'sel':'')}>
 {continents.includes(region)&&region!=='欧洲'?<span>{region}<En>{areaNames[region]}</En></span>:<span>七大洲<En>Continents</En></span>}<ChevronRight/>
 <select aria-label="按大洲探索" value={continents.includes(region)?region:''} onChange={e=>reset(e.target.value||'全球')}>
 <option value="">全球 World</option>{continents.map(c=><option key={c} value={c}>{c} {areaNames[c]} · {books.filter(b=>b.continent===c).length} 部</option>)}
 </select>
</label></div><button className={author||include||used.length?'sel':''} onClick={()=>nav('地图筛选')}><SlidersHorizontal/><span>筛选<En>Filter</En></span></button>{(topic||mine||used.length>0)&&<button className="scope" title="退出，回到全部作品" onClick={()=>reset(topic?'全球':region)}>{topic?'专题：'+topic.title:mine?'我的书房':used.map(x=>x[1]).join('、')}<X/></button>}</div>
<aside ref={aside}>{b?<><div className="meta"><span>{group?<button onClick={()=>pick(null)}><X/>{group.name||pin.place} · {list.length} 部</button>:'档案　'+String(b.id).padStart(3,'0')}</span><div>{[-1,1].map(d=><button title={d===1?'下一案':'上一案'} key={d} onClick={()=>{step.d=d;select(list[(list.indexOf(b)+d+list.length)%list.length])}}>{d===1?<ChevronRight/>:<ChevronLeft/>}</button>)}</div></div>
<article key={b.id}><Art b={b}/><div className="title"><h1>{b.title}<En>{b.en}</En></h1><button aria-pressed={!!store[b.id]?.want} title={store[b.id]?.want?"取消想读":"加入想读"} className={'ribbon '+(store[b.id]?.want?'saved':'')} onClick={()=>mark(b,'want')}><Bookmark fill={store[b.id]?.want?'currentColor':'none'}/></button>
</div><div className="by">{b.author}<En>{latin[b.author]}</En>　·　{b.year}</div>
<div className="place"><MapPin/>{b.continent==='南极洲'?'南极航迹（虚构）':pin.place} <span>·</span> {here.role.replace(/所在城市$/,'')}{['目录','二手'].includes(here.grade)&&'（待核）'}</div>
<div className="tags">{b.tags.map(t=><button key={t} onClick={()=>{nav('检索书库');search(t)}}>{t}</button>)}</div>
<p>{b.intro||b.keys}</p>
<button className="primary" onClick={()=>open(b)}>查看档案 <ArrowRight/></button>
{region==='南极洲'&&available.some(x=>x.id===402)&&<button className="polar" onClick={()=>open(find(402))}>另读《The Dark》· 南极科考站 <ChevronRight/></button>}</article></>:<><h3>当前范围没有可定位的作品</h3><button className="primary" onClick={()=>reset()}>重置筛选</button><button onClick={()=>nav(shelf)}>查看本区书目</button></>}</aside>
<div className="credit"><button onClick={()=>nav(shelf)}><BookOpen/>{shelf} · {available.length} 部</button><button title="地图说明" onClick={()=>nav('地图说明')}><Info/>地图 {pool.length} 部</button></div>
</main>
<footer><button onClick={()=>when(2025)}><CalendarDays/><span>出版年代<En>Published</En></span> <strong>{until===2025?'全部年代':'至 '+until}</strong></button>
<div className="slider" title={String(until)}><output>{until===2025?"全部年代":"至 "+until+" 年"}</output><River until={until}/><input style={{translate:'0 '+bend(until)+'px'}} aria-label="出版年份上限" type="range" min="1820" max="2025" value={until} onChange={e=>{when(+e.target.value);pick(null);fly(null)}}/>{[1820,1870,1900,1930,1960,1990,2025].map(y=><small key={y} title={y+' 年的地图'} onClick={()=>{when(y);pick(null);fly(null)}} style={{left:(y-1820)/205*100+'%'}}>{y}</small>)}</div>
<button className="dice" disabled={!pool.length} onClick={()=>{let opts=pool.filter(x=>x!==b);pick(null);fly(null);step.d=1;select(opts[Math.floor(Math.random()*opts.length)]||b,true)}}><Dices/><span>随机一案<En>Random Case</En></span></button><Waves/></footer>
{(panel||detail)&&<Shade close={()=>nav('')}><section role="dialog" aria-modal="true" ref={page} onScroll={scroll.onScroll} key={pageKey}>
<div className="bar"><h2>{detail?'案件档案':panel}<En>{detail?'Case File':tabNames[panel]}</En></h2><button title="关闭" onClick={()=>detail?open(null):nav('')}><X/></button></div>
{detail?<><Art b={detail}/><h1>{detail.title}<En>{detail.en}</En></h1><p className="origin">{detail.continent}{detail.country?' · '+detail.country:''}</p><button onClick={()=>{nav('检索书库');search(detail.author)}}><span>{detail.author}<En>{latin[detail.author]}</En> · {detail.year}</span> <ChevronRight/></button><p>{detail.intro||detail.tags.join(' · ')}</p>
<div className="actions">{['want','done'].map((k,i)=><button className={store[detail.id]?.[k]?'sel':''} key={k} onClick={()=>mark(detail,k)}>{store[detail.id]?.[k]?<Check/>:<BookOpen/>}{i?'已读':'想读'}</button>)}</div>{store[detail.id]&&<label className="note">读书笔记<textarea rows="3" maxLength="1000" placeholder="记下猜到的凶手，或喜欢的一句话。只存在你的浏览器里。" value={store[detail.id].note||''} onChange={e=>mark(detail,'note',e.target.value)}/></label>}<div className="tags">{detail.tags.map(t=><button key={t} onClick={()=>{nav('检索书库');search(t)}}>{t}</button>)}</div>{topics.filter(t=>t.books.some(x=>x.id===detail.id)).map(t=><button className="back" key={t.id} onClick={()=>{nav('专题');study(t)}}>收入专题《{t.title}》<ChevronRight/></button>)}<h3>地点与出处<En>Places & Sources</En></h3>
{detail.scenes.map((s,i)=><div key={i} className="scene"><strong>{s.place} · {s.kind}</strong><p>{s.role}</p><div className="actions"><a href={s.url} target="_blank" rel="noreferrer">{s.grade}出处 <ExternalLink/></a>{s.lng&&<button onClick={()=>go(detail,s)}>地图定位 <MapPin/></button>}</div></div>)}<small>原文链接可能剧透。目录及二手场景待核。</small></>:panel==='地图筛选'?<>
<p>选中的条件会同时作用于地图和检索。</p>{filters}<h3>作家<En>Author</En></h3><select aria-label="按作家筛选" value={author} onChange={e=>{who(e.target.value);pick(null);fly(null)}}><option value="">全部作家</option>{authors.map(a=><option key={a}>{a}</option>)}</select><p><label><input type="checkbox" checked={include} onChange={()=>{extra(!include);pick(null)}}/> 包含目录与二手资料的待核地点</label></p><button className="primary" onClick={()=>nav('')}>查看 {pool.length} 部作品</button></>:panel==='地图说明'?<><button className="back" onClick={()=>{nav('');greet(true)}}><BookOpen/>再看一次功能简介</button><p>全库 {books.length} 部 · {authors.length} 位作家及创作团体。地图按故事地点分洲。地图点通常为城市或邻近城镇。南极航迹取自《冰斯芬克斯》原著船位，是虚构航程，不能用于导航。各洲书目也包含没有可靠坐标的作品。圆点数字是附近不同作品数，点击可放大并浏览。年份为参考出版或连载年份，不同版本可能有差异。</p><p>地图默认使用原著、作者与出版方资料。筛选可开启待核地点。书房标记保存在当前浏览器，可导出备份或复制链接带走。</p><p>地理数据 Natural Earth、Wikidata、<a href="https://www.geonames.org/">GeoNames</a>（<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>，选取城市点并翻译）。插画为氛围示意。</p><p>拖动出版年代，地图会换成那个年代的样子：国名按当年的称呼，铁路、航线按开通年份出现，走向为示意。山脉、沙漠、海深与山影取自 Natural Earth，林地只标大致分布。城市按建城年份出现，改过名的写当时的名字，年份参考 Wikidata，少数为约数；城区范围是今天的，只在 1990 年以后、放大时显示。未画历史疆界；国界线只在 1992 年以后、放大时显示。</p></>:panel==='专题'?reading?<Topic t={reading} find={find} read={open} back={()=>study(null)} showMap={()=>tour(reading)}/>:<TopicList topics={topics} open={study}/>:panel==='我的书房'?<Shelf {...{store,books,update,results}} showMap={()=>{reset();only(true);const x=books.find(x=>store[x.id]);choose(x);show('')}}/>:panel==='目录'?tabs.map((t,i)=><button key={t} className="result" onClick={()=>nav(i?t:'')}><Icon of={tabIcons[t]}/><span>{t}<En>{tabNames[t]}</En></span><ChevronRight/></button>).concat(<button key="简介" className="result" onClick={()=>{nav('');greet(true)}}><Info/><span>功能简介<En>Guide</En></span><ChevronRight/></button>):<>
<input autoFocus className="field" placeholder="试试「孤岛」「数学老师」「贝克街」" value={query} onChange={e=>search(e.target.value)}/>
{searching&&<>{filters}<div className="actions sort"><small>排序 <En>Sort</En></small>{['默认','最早','最新'].map(o=><button key={o} aria-pressed={order===o} className={order===o?'sel':''} onClick={()=>sort(o)}>{o}</button>)}{pool.length>0&&used.length>0&&<button onClick={()=>nav('')}><MapPin/>在地图上看</button>}</div></>}
{panel==='作家档案'?authors.filter(a=>matchAuthor(a,query)).map(a=><details key={a}><summary>{a}<En>{latin[a]}</En>　·　{books.filter(x=>x.author===a).length} 部</summary>{results(books.filter(x=>x.author===a))}</details>):<><p>{filtered.length} 部作品 {panel===shelf?'· 含未定位作品':''} {panel==='虚构之地'?'· 小说中的场景与代称':''}</p>{results(filtered)}</>}</>}
</section></Shade>}
{gift&&<div className="toast" role="alertdialog" aria-label="并入书房"><span>{Object.keys(gift).length?'链接里有 '+Object.keys(gift).length+' 部作品，要并入你的书房吗？':'这个书房链接里没有可识别的作品。'}</span>{Object.keys(gift).length>0&&<button className="primary" onClick={()=>{update(shelfStore.merge(store,gift));drop();nav('我的书房')}}>并入</button>}<button onClick={drop}>不用了</button></div>}
{hello&&!gift&&<Welcome close={()=>greet(false)}/>}
{warning&&<div className="toast" role="status"><span>{warning}</span><button title="知道了" onClick={()=>warn('')}><X/></button></div>}
</div>}
createRoot(document.getElementById('root')).render(<App/>)
