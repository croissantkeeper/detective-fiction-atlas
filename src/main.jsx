import React,{useEffect,useState} from 'react'
import{createRoot} from 'react-dom/client'
import{Globe2,BookOpen,Bookmark,ChevronLeft,ChevronRight,ArrowRight,Search,X,Moon,Sun,Dices,SlidersHorizontal,MapPin,Check,ExternalLink,Library,CalendarDays,Menu,Info} from 'lucide-react'
import Atlas from './Map'
import books from './books.json'
import{matchBook,matchAuthor} from './search'
import './style.css'
const authors=[...new Set(books.map(b=>b.author))],regions=['全球','日本','中国','欧洲'],continents=['亚洲','欧洲','非洲','北美洲','南美洲','大洋洲','南极洲'],tabs=['地图探索','作家档案','虚构之地','我的书房']
const find=id=>books.find(b=>b.id===id)
const read=()=>{try{return JSON.parse(localStorage.mystery||'{}')}catch{return {}}}
import Art from './Art'
function App(){
const [store,save]=useState(read),[night,toggle]=useState(false),[panel,show]=useState(''),[detail,open]=useState(null),[query,search]=useState(''),[region,area]=useState('全球'),[choice,choose]=useState(find(32)),[author,who]=useState(''),[until,when]=useState(2025),[include,extra]=useState(false),[focus,fly]=useState(null),[group,pick]=useState(null),[city,locate]=useState('伦敦'),[warning,warn]=useState('')
function mark(b,type){let x={...store,[b.id]:{...store[b.id],[type]:!store[b.id]?.[type]}};save(x);try{localStorage.mystery=JSON.stringify(x)}catch{warn('浏览器未允许保存，标记仅本次有效')}}
const inRegion=x=>region==='全球'||x.continent===region||x.region===region
const available=books.filter(x=>inRegion(x)&&(!author||author===x.author)&&x.year<=until)
const points=[]
for(const b of available)for(const s of b.scenes){
 if(s.lng==null||(!include&&!['原著','出版方'].includes(s.grade)))continue
 let p=points.find(x=>x.place===s.place)
 if(!p){p={...s,continent:b.continent,books:[]};points.push(p)}if(!p.books.includes(b))p.books.push(b)}
const pool=[...new Set(points.flatMap(p=>p.books))],list=group?.books.filter(b=>pool.includes(b))||pool,b=list.includes(choice)?choice:list[0],pin=points.find(p=>p.place===city&&p.books.includes(b))||points.find(p=>p.books.includes(b))
function reset(r='全球'){area(r);fly(null);pick(null);who('');when(2025);extra(false);choose(find(r==='日本'?3:r==='中国'?20:r==='大洋洲'?417:r==='南美洲'?409:r==='北美洲'?424:32));locate('')}
function select(x,random=false){choose(x);if(group&&!random)return;const p=points.find(p=>p.books.includes(x));locate(p?.place);if(p&&(random||p.place!==city))fly({...p})}
function go(x,s){reset();extra(!['原著','出版方'].includes(s.grade));choose(x);locate(s.place);fly({...s});show('');open(null)}
function nav(x){show(x);search('');open(null)}
useEffect(()=>{function key(e){if(e.key==='Escape')detail?open(null):show('');if(e.key==='/'&&!['INPUT','SELECT'].includes(e.target.tagName)){e.preventDefault();nav('检索书库')}}window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[detail])
const shelf=region+'书目'
let filtered=(panel===shelf?available:books).filter(x=>matchBook(x,query)&&(panel!==tabs[2]||x.scenes.some(s=>['小说场景','代称'].includes(s.kind)))&&(panel!==tabs[3]||store[x.id]?.want||store[x.id]?.done))
function results(rows){return rows.length?rows.map(x=><button className="result" key={x.id} onClick={()=>open(x)}><Art b={x}/><div><strong>{x.title}</strong><small>{x.author} · {x.year}</small><small>{x.scenes.map(s=>s.place).join(' / ')} {store[x.id]?.done?' · 已读':store[x.id]?.want?' · 想读':''}</small></div><ChevronRight/></button>):<p>暂无作品。可在书目中点击书签加入想读，或更换搜索线索。</p>}
const range=(until-1820)/205*100
return <div className={'app '+(night?'night':'')}>
<header><button className="logo" onClick={()=>{reset();nav('')}}><span><Search/></span>推理小说地图<small>Detective Fiction Atlas</small></button>
<nav>{tabs.map((t,i)=><button key={t} className={(panel||tabs[0])===t?'active':''} onClick={()=>i?nav(t):nav('')}>{t}</button>)}</nav>
<button aria-label="检索书库" className="search" onClick={()=>nav('检索书库')}><Search/><span>搜索作品、作家、线索</span><kbd>/</kbd></button>
<button title="切换明暗" onClick={()=>toggle(!night)}>{night?<Sun/>:<Moon/>}</button><button aria-label="目录" className="mobile" onClick={()=>nav('目录')}><Menu/></button></header>
<main>
<Atlas {...{points,selected:pin?.place,region,night,focus,year:until}} onPick={(p,items)=>{pick({books:[...new Set(items.flatMap(q=>q.books))],name:items.length>1?p.place+'等 '+items.length+' 地':''});choose(p.books[0]);locate(p.place)}}/>
<div className="tools"><div>{regions.map((r,i)=><button key={r} className={region===r?'sel':''} onClick={()=>reset(r)}>{i===0&&<Globe2/>}{r}</button>)}
<label className={'continents '+(continents.includes(region)&&region!=='欧洲'?'sel':'')}>
 {continents.includes(region)&&region!=='欧洲'?region:'七大洲'}<ChevronRight/>
 <select aria-label="按大洲探索" value={continents.includes(region)?region:''} onChange={e=>reset(e.target.value||'全球')}>
 <option value="">全球</option>{continents.map(c=><option key={c} value={c}>{c} · {books.filter(b=>b.continent===c).length} 部</option>)}
 </select>
</label></div><button className={author||include?'sel':''} onClick={()=>nav('地图筛选')}><SlidersHorizontal/>筛选</button></div>
<aside>{b?<><div className="meta"><span>{group?<button onClick={()=>pick(null)}><X/>{group.name||pin.place} · {list.length} 部</button>:'档案　'+String(b.id).padStart(3,'0')}</span><div>{[-1,1].map(d=><button title={d===1?'下一案':'上一案'} key={d} onClick={()=>select(list[(list.indexOf(b)+d+list.length)%list.length])}>{d===1?<ChevronRight/>:<ChevronLeft/>}</button>)}</div></div>
<article key={b.id}><Art b={b}/><div className="title"><h1>{b.title}</h1><button aria-pressed={!!store[b.id]?.want} title={store[b.id]?.want?"取消想读":"加入想读"} className={'ribbon '+(store[b.id]?.want?'saved':'')} onClick={()=>mark(b,'want')}><Bookmark fill={store[b.id]?.want?'currentColor':'none'}/></button>
</div><div className="by">{b.author}　·　{b.year}</div>
<div className="place"><MapPin/>{b.continent==='南极洲'?'南极航迹（虚构）':pin.place} <span>·</span> {pin.role.replace(/所在城市$/,'')}{['目录','二手'].includes(pin.grade)&&'（待核）'}</div>
<div className="tags">{b.tags.map(t=><button key={t} onClick={()=>{nav('检索书库');search(t)}}>{t}</button>)}</div>
<p>{b.intro||b.keys}</p>
<button className="primary" onClick={()=>open(b)}>查看档案 <ArrowRight/></button>
{region==='南极洲'&&available.some(x=>x.id===402)&&<button className="polar" onClick={()=>open(find(402))}>另读《The Dark》· 南极科考站 <ChevronRight/></button>}</article></>:<><h3>当前范围没有可定位的作品</h3><button className="primary" onClick={()=>reset()}>重置筛选</button><button onClick={()=>nav(shelf)}>查看本区书目</button></>}</aside>
<div className="credit"><button onClick={()=>nav(shelf)}><BookOpen/>{shelf} · {available.length} 部</button><button title="地图说明" onClick={()=>nav('地图说明')}><Info/>地图 {pool.length} 部</button></div>
</main>
<footer><button onClick={()=>when(2025)}><CalendarDays/>出版年代 <strong>{until===2025?'全部年代':'至 '+until}</strong></button>
<div className="slider" title={String(until)}><output>{until===2025?"全部年代":"至 "+until+" 年"}</output><div style={{width:range+'%'}}/><input aria-label="出版年份上限" type="range" min="1820" max="2025" value={until} onChange={e=>{when(+e.target.value);pick(null);fly(null)}}/>{[1820,1870,1900,1930,1960,1990,2025].map(y=><small key={y} title={y+' 年的地图'} onClick={()=>{when(y);pick(null);fly(null)}} style={{left:(y-1820)/205*100+'%'}}>{y}</small>)}</div>
<button className="dice" disabled={!pool.length} onClick={()=>{let opts=pool.filter(x=>x!==b);pick(null);fly(null);select(opts[Math.floor(Math.random()*opts.length)]||b,true)}}><Dices/>随机一案</button></footer>
{(panel||detail)&&<div className="shade" onMouseDown={e=>{if(e.target===e.currentTarget)nav('')}}><section role="dialog" aria-modal="true" key={detail?.id||panel}>
<div className="bar"><h2>{detail?'案件档案':panel}</h2><button title="关闭" onClick={()=>detail?open(null):nav('')}><X/></button></div>
{detail?<><Art b={detail}/><h1>{detail.title}</h1><p className="origin">{detail.continent}{detail.country?' · '+detail.country:''}</p><button onClick={()=>{nav('检索书库');search(detail.author)}}>{detail.author} · {detail.year} <ChevronRight/></button><p>{detail.intro||detail.tags.join(' · ')}</p>
<div className="actions">{['want','done'].map((k,i)=><button className={store[detail.id]?.[k]?'sel':''} key={k} onClick={()=>mark(detail,k)}>{store[detail.id]?.[k]?<Check/>:<BookOpen/>}{i?'已读':'想读'}</button>)}</div><h3>地点与出处</h3>
{detail.scenes.map((s,i)=><div key={i} className="scene"><strong>{s.place} · {s.kind}</strong><p>{s.role}</p><div className="actions"><a href={s.url} target="_blank" rel="noreferrer">{s.grade}出处 <ExternalLink/></a>{s.lng&&<button onClick={()=>go(detail,s)}>地图定位 <MapPin/></button>}</div></div>)}<small>原文链接可能剧透。目录及二手场景待核。</small></>:panel==='地图筛选'?<>
<p>按作者浏览可定位作品</p><select value={author} onChange={e=>{who(e.target.value);pick(null);fly(null)}}><option value="">全部作家</option>{authors.map(a=><option key={a}>{a}</option>)}</select><p><label><input type="checkbox" checked={include} onChange={()=>{extra(!include);pick(null)}}/> 包含目录与二手资料的待核地点</label></p><button className="primary" onClick={()=>nav('')}>查看 {pool.length} 部作品</button></>:panel==='地图说明'?<><p>全库 {books.length} 部 · {authors.length} 位作家及创作团体。地图按故事地点分洲。地图点通常为城市或邻近城镇。南极航迹取自《冰斯芬克斯》原著船位，是虚构航程，不能用于导航。各洲书目也包含没有可靠坐标的作品。圆点数字是附近不同作品数，点击可放大并浏览。年份为参考出版或连载年份，不同版本可能有差异。</p><p>地图默认使用原著、作者与出版方资料。筛选可开启待核地点。书房标记保存在当前浏览器。</p><p>地理数据 Natural Earth、Wikidata、<a href="https://www.geonames.org/">GeoNames</a>（<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>，选取城市点并翻译）。插画为氛围示意。</p><p>拖动出版年代，地图会换成那个年代的样子：国名按当年的称呼，铁路、航线按开通年份出现，走向为示意。山脉与沙漠取自 Natural Earth，林地只标大致分布。未画历史疆界；国界线只在 1992 年以后、放大时显示。</p></>:panel==='目录'?tabs.map((t,i)=><button key={t} className="result" onClick={()=>nav(i?t:'')}>{t}</button>):<>
<input autoFocus className="field" placeholder="试试「孤岛」「数学老师」「贝克街」" value={query} onChange={e=>search(e.target.value)}/>
{panel===tabs[1]?authors.filter(a=>matchAuthor(a,query)).map(a=><details key={a}><summary>{a}　·　{books.filter(x=>x.author===a).length} 部</summary>{results(books.filter(x=>x.author===a))}</details>):<><p>{filtered.length} 部作品 {panel===shelf?'· 含未定位作品':''} {panel===tabs[2]?'· 小说中的场景与代称':''}</p>{results(filtered)}</>}</>}
{warning}</section></div>}
</div>}
createRoot(document.getElementById('root')).render(<App/>)
