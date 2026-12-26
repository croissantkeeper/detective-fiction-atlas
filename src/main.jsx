import React,{useEffect,useRef,useState} from 'react'
import{createRoot} from 'react-dom/client'
import{Globe2,BookOpen,Bookmark,ChevronLeft,ChevronRight,ArrowRight,Search,X,Moon,Sun,Dices,SlidersHorizontal,MapPin,Check,ExternalLink,Library,CalendarDays,Menu,Info,Layers,Feather,Castle,BookMarked,Fingerprint,KeyRound,TrainFront,UserSearch,Map as MapIcon,Languages,Ship,Spline} from 'lucide-react'
import Atlas from './Map'
import City,{cities} from './City'
import books from './books.json'
import{matchBook,matchAuthor} from './search'
import {facets,passes,terms} from './facets'
import * as shelfStore from './store'
import Shelf from './Shelf'
import rawTopics from './topics.json'
import {TopicList,Topic} from './Topics'
import {Shade,useCard,usePanel,step,mist} from './motion'
import Ridge from './Ridge'
import River,{Waves,bend} from './River'
import Welcome,{fresh} from './Welcome'
import {En,latin} from './English'
import {tr,en,chosen as langChosen,setLang} from './lang'
import Language from './Language'
import Figure from './Figure'
import sleuthData from '../data/detectives.json'
import {title,intro,draft,author as penName,detective as sleuthName,tag,kind,country,role,place as placeName,localize} from './text'
import './style.css'
const authors=[...new Set(books.map(b=>b.author))],regions=['全球','日本','中国','欧洲'],continents=['亚洲','欧洲','非洲','北美洲','南美洲','大洋洲','南极洲'],tabs=['地图探索','专题','作家档案','虚构之地','我的书房']
const tabNames={地图探索:'Map',专题:'Topics',作家档案:'Authors',虚构之地:'Imagined Places',我的书房:'My Study',检索书库:'Search',地图筛选:'Map Filters',地图说明:'About the Map',目录:'Menu',名侦探:'Detective'}
const areaNames={全球:'World',日本:'Japan',中国:'China',亚洲:'Asia',欧洲:'Europe',非洲:'Africa',北美洲:'North America',南美洲:'South America',大洋洲:'Oceania',南极洲:'Antarctica'},groupNames={风格:'Style',经典套路:'Classic Tropes',舞台:'Setting',主角:'Protagonist',年代:'Period'}
const tabIcons={地图探索:Globe2,专题:Layers,作家档案:Feather,虚构之地:Castle,我的书房:BookMarked},groupIcons={风格:Fingerprint,经典套路:KeyRound,舞台:TrainFront,主角:UserSearch,年代:CalendarDays}
const towns=Object.keys(cities)
const topics=rawTopics.map(localize)
// 界面里的固定词：栏目、地区、筛选分组与选项、来源等级
const others={全部:'All',默认:'Default',最早:'Oldest',最新:'Newest',原著:'Novel',出版方:'Publisher',目录:'Catalogue',二手:'Secondary'}
const word=x=>en&&(tabNames[x]||areaNames[x]||groupNames[x]||terms[x]||others[x])||x
const works=n=>tr(n+' 部',n+(n===1?' work':' works'))
const Icon=({of})=>of?React.createElement(of):null
const find=id=>books.find(b=>b.id===id)
// 名侦探：有小剪影的站在地图上；作家或侦探的作品落在两处以上才连红线
const cases=Object.fromEntries(Object.keys(sleuthData).map(d=>[d,books.filter(b=>b.detective===d)])),sleuths=Object.entries(sleuthData).filter(([,d])=>d.figure).map(([name,d])=>({name,...d}))
const spread=list=>new Set(list.flatMap(b=>b.scenes.filter(s=>s.lng!=null&&['原著','出版方'].includes(s.grade)).map(s=>s.place))).size
const spans={侦探:Object.fromEntries(Object.entries(cases).map(([d,l])=>[d,spread(l)])),作家:Object.fromEntries(authors.map(a=>[a,spread(books.filter(b=>b.author===a))]))}
const known=id=>!!find(id),last=shelfStore.view()
import Art from './Art'
function App(){
const [asking,ask]=useState(!langChosen),[hello,greet]=useState(fresh)
const [store,save]=useState(()=>shelfStore.load(known)),[still,rest]=useState(shelfStore.still),[night,toggle]=useState(!!last.night),[panel,show]=useState(''),[detail,open]=useState(null),[query,search]=useState(''),[region,area]=useState([...regions,...continents].includes(last.region)?last.region:'全球'),[choice,choose]=useState(find(last.id)||find(32)),[author,who]=useState(''),[sleuth,shadow]=useState(''),[dossier,look]=useState(''),[until,when]=useState(2025),[include,extra]=useState(false),[focus,fly]=useState(null),[group,pick]=useState(null),[city,locate]=useState(''),[town,settle]=useState(''),[warning,warn]=useState(''),[mine,only]=useState(false),[topic,follow]=useState(null),[reading,study]=useState(null),[picked,filter]=useState({}),[order,sort]=useState('默认'),[limit,more]=useState(60),[gift,receive]=useState(()=>shelfStore.fromLink(known))
function update(x){save(x);if(!shelfStore.keep(x))warn(tr('浏览器未允许保存，标记仅本次有效','Your browser won’t allow saving, so marks last only for this visit.'))}
const drop=()=>{receive(null);history.replaceState(null,'',location.pathname+location.search)}
function mark(b,type,value){
 const now=shelfStore.load(known),x={...store,...now},one={...x[b.id],[type]:type==='note'?value:!x[b.id]?.[type]}
 if(type==='done'&&one.done)one.want=false
 for(const k of ['want','done','note'])if(!one[k])delete one[k]
 if(Object.keys(one).length)x[b.id]=one;else delete x[b.id]
 update(x);if(type==='want'&&one.want&&!Object.keys(store).length)warn(tr('已放进我的书房，下次打开还在。','Saved to My Study. It will be here next time.'))}
const inRegion=x=>region==='全球'||x.continent===region||x.region===region
const chosen=topic&&new Set(topic.books.map(x=>x.id))
const available=books.filter(x=>chosen?chosen.has(x.id):inRegion(x)&&(!author||author===x.author)&&(!sleuth||sleuth===x.detective)&&(!mine||store[x.id])&&passes(x,picked)&&x.year<=until)
const points=[]
for(const b of available)for(const s of b.scenes){
 if(s.lng==null||(!include&&!['原著','出版方'].includes(s.grade)))continue
 let p=points.find(x=>x.place===s.place)
 if(!p){p={...s,continent:b.continent,books:[]};points.push(p)}if(!p.books.includes(b))p.books.push(b)}
const pool=[...new Set(points.filter(p=>!town||p.place===town).flatMap(p=>p.books))],list=group?.books.filter(b=>pool.includes(b))||pool,b=list.includes(choice)?choice:list[0],pin=points.find(p=>p.place===city&&p.books.includes(b))||points.find(p=>p.books.includes(b))
const shown=s=>include||['原著','出版方'].includes(s.grade)
// 街区图上的作品：写到街区的按街区归，只写到城市的另列
const streets={},vague=[]
if(town)for(const x of pool){const at=[...new Set(x.scenes.filter(s=>s.place===town&&shown(s)&&s.spot).map(s=>s.spot))];at.forEach(k=>(streets[k]||=[]).push(x));if(!at.length)vague.push(x)}
const here=b?.scenes.find(s=>s.place===pin.place&&(include||['原著','出版方'].includes(s.grade)))
function reset(r='全球'){enter('');area(r);only(false);follow(null);filter({});fly(null);pick(null);who('');shadow('');when(2025);extra(false);choose(find(r==='日本'?3:r==='中国'?20:r==='大洋洲'?417:r==='南美洲'?409:r==='北美洲'?424:32));locate('')}
function select(x,random=false){choose(x);if((group||town)&&!random)return;const p=points.find(p=>p.books.includes(x));locate(p?.place);if(p&&(random||p.place!==city))fly({...p})}
// 牵红线：只留这位作家或侦探的作品，地图缩放到能看见全部地点
function trace(type,name){reset();type==='侦探'?shadow(name):who(name);const x=(type==='侦探'?cases[name]:books.filter(b=>b.author===name)).find(x=>spread([x]));if(x)choose(x);show('');open(null);study(null)}
function meet(name){nav('名侦探');look(name)}
// 大地图与街区图之间隔一阵雾
function enter(name){if(name!==town&&!still)mist(name);settle(name)}
function visit(name){enter(name);locate(name);pick(null);fly(null)}
function go(x,s){reset();extra(!['原著','出版方'].includes(s.grade));choose(x);locate(s.place);fly({...s});show('');open(null)}
const thread=(author||sleuth)&&points.length>1?author||sleuth:''
// 当前这部作品能牵的线：先看侦探，再看作家
const lead=b&&(spans.侦探[b.detective]>1?['侦探',b.detective]:spans.作家[b.author]>1?['作家',b.author]:null)
const called=([type,name])=>type==='侦探'?sleuthName(name):penName(name)
const aside=useRef(),page=useRef(),pageKey=detail?'作品'+detail.id:panel&&panel+(panel==='专题'&&reading?reading.id:panel==='名侦探'?dossier:'')
useCard(aside,b?.id)
const scroll=usePanel(page,pageKey,detail?2:panel==='专题'&&reading?1:0)
function nav(x){scroll.forget();show(x);search('');open(null);study(null);more(60);warn('')}
function tour(t){reset(t.region);follow(t);const x=t.books.map(x=>find(x.id)).find(x=>x.scenes.some(s=>s.lng!=null&&['原著','出版方'].includes(s.grade)));choose(x);show('');study(null)}
useEffect(()=>shelfStore.keepView({night,region:topic?'全球':region,id:choice?.id}),[night,region,choice,topic])
useEffect(()=>{const sync=e=>{if(e.key==='mystery')save(shelfStore.load(known))};const open=()=>receive(shelfStore.fromLink(known));window.addEventListener('storage',sync);window.addEventListener('hashchange',open);return()=>{window.removeEventListener('storage',sync);window.removeEventListener('hashchange',open)}},[])
useEffect(()=>{function key(e){if(e.key==='Escape')detail?open(null):show('');if(e.key==='/'&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){e.preventDefault();nav('检索书库')}}window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[detail])
const shelf=region+'书目',shelfName=tr(shelf,region==='全球'?'All Books':'Books: '+areaNames[region])
const heading=panel===shelf?shelfName:word(panel)
let filtered=(panel===shelf?available:books).filter(x=>matchBook(x,query)&&(panel!=='虚构之地'||x.scenes.some(s=>['小说场景','代称'].includes(s.kind))))
const searching=panel==='检索书库',matched=filtered
if(searching)filtered=filtered.filter(x=>passes(x,picked))
if(order!=='默认')filtered=[...filtered].sort((a,b)=>order==='最早'?a.year-b.year:b.year-a.year)
const tally=(g,n)=>matched.filter(x=>passes(x,picked,g)&&facets[g][n](x)).length
const toggleFacet=(g,n)=>{more(60);pick(null);filter({...picked,[g]:picked[g]?.includes(n)?picked[g].filter(x=>x!==n):[...picked[g]||[],n]})}
const used=Object.entries(picked).flatMap(([g,a])=>a.map(n=>[g,n]))
function results(rows){return rows.length?<>{rows.slice(0,limit).map(x=><button className="result" key={x.id} onClick={()=>open(x)}><Art b={x}/><div><strong>{title(x)}</strong><En>{x.en}</En><small>{penName(x.author)} · {x.year}</small><small>{x.scenes.map(s=>placeName(s.place)).join(' / ')} {store[x.id]?.done?tr(' · 已读',' · Read'):store[x.id]?.want?tr(' · 想读',' · To read'):''}</small></div><ChevronRight/></button>)}{rows.length>limit&&<button className="more" onClick={()=>more(limit+60)}>{tr('再看 '+Math.min(60,rows.length-limit)+' 部','Show '+Math.min(60,rows.length-limit)+' more')}</button>}</>:<p>{tr('没有符合的作品，换个线索或减少筛选试试。','No matches. Try another clue, or remove a filter.')}</p>}
const filters=<div className="filters">{Object.entries(facets).map(([g,items])=><details key={g} open={!!picked[g]?.length||g==='风格'||g==='经典套路'}><summary><Icon of={groupIcons[g]}/>{word(g)}<En>{groupNames[g]}</En>{picked[g]?.length?tr(' · 已选 ',' · selected ')+picked[g].length:''}</summary><div className="chips">{Object.keys(items).map(n=>{const c=tally(g,n),on=!!picked[g]?.includes(n);return (c>0||on)&&<button key={n} aria-pressed={on} className={on?'sel':''} onClick={()=>toggleFacet(g,n)}>{word(n)}<En>{terms[n]}</En> <small>{c}</small></button>})}</div></details>)}{used.length>0&&<button className="back" onClick={()=>filter({})}><X/>{tr('清除 '+used.length+' 项筛选','Clear '+used.length+(used.length>1?' filters':' filter'))}</button>}</div>
const motion=<button key="动效" className="result" aria-pressed={!still} onClick={()=>{shelfStore.keepStill(!still);rest(!still)}}><Ship/><span>{tr('地图动效','Map animation')}<En>Animation</En></span><em>{still?tr('已关','Off'):tr('已开','On')}</em></button>
return <div className={'app '+(night?'night':'')}>
<header><Ridge/><button className="logo" onClick={()=>{reset();nav('')}}><span><Search/></span>{en?'Detective Fiction Atlas':<>推理小说地图<small>Detective Fiction Atlas</small></>}</button>
<nav>{tabs.map((t,i)=><button key={t} className={(panel||tabs[0])===t?'active':''} onClick={()=>i?nav(t):nav('')}><Icon of={tabIcons[t]}/><span>{word(t)}<En>{tabNames[t]}</En></span>{t==='我的书房'&&Object.keys(store).length>0&&<sup>{Object.keys(store).length}</sup>}</button>)}</nav>
<button aria-label={tr('检索书库','Search')} className="search" onClick={()=>nav('检索书库')}><Search/><span>{tr('搜索作品、作家、线索','Titles, authors, clues')}</span><kbd>/</kbd></button>
<button className="lang" title={tr('Switch to English','切换到中文')} aria-label={tr('Switch to English','切换到中文')} onClick={()=>setLang(tr('en','zh'))} lang={tr('en','zh-CN')}>{tr('EN','中')}</button><button title={tr('切换明暗','Light or dark')} onClick={()=>toggle(!night)}>{night?<Sun/>:<Moon/>}</button><button aria-label={tr('目录','Menu')} className="mobile" onClick={()=>nav('目录')}><Menu/></button></header>
<main>
{town?<City still={still} key={town} {...{name:town,books:streets,rest:vague,night,year:until}} spot={here?.spot||b?.scenes.find(s=>s.place===town&&shown(s)&&s.spot)?.spot} onPick={(all,name)=>{pick({books:all,name});choose(all[0]);locate(town)}} onRest={all=>{pick({books:all,name:tr(town+' · 未写街区','Somewhere in '+placeName(town))});choose(all[0]);locate(town)}} close={()=>{enter('');pick(null)}}/>:<Atlas still={still} sleuths={sleuths} onSleuth={meet} thread={thread} towns={towns} onEnter={visit} {...{points,selected:pin?.place,region,night,focus,year:topic&&until===2025?topic.year:until}} onPick={(p,items)=>{pick({books:[...new Set(items.flatMap(q=>q.books))],name:items.length>1?tr(p.place+'等 '+items.length+' 地',placeName(p.place)+' +'+(items.length-1)):''});choose(p.books[0]);locate(p.place)}}/>}
<div className="tools"><div>{regions.map((r,i)=><button key={r} className={region===r?'sel':''} onClick={()=>reset(r)}>{i===0&&<Globe2/>}<span>{word(r)}<En>{areaNames[r]}</En></span></button>)}
<label className={'continents '+(continents.includes(region)&&region!=='欧洲'?'sel':'')}>
 {continents.includes(region)&&region!=='欧洲'?<span>{word(region)}<En>{areaNames[region]}</En></span>:<span>{tr('七大洲','Continents')}<En>Continents</En></span>}<ChevronRight/>
 <select aria-label={tr('按大洲探索','Explore by continent')} value={continents.includes(region)?region:''} onChange={e=>reset(e.target.value||'全球')}>
 <option value="">{tr('全球 World','World')}</option>{continents.map(c=><option key={c} value={c}>{tr(c+' '+areaNames[c],areaNames[c])} · {works(books.filter(b=>b.continent===c).length)}</option>)}
 </select>
</label></div><button className={author||sleuth||include||used.length?'sel':''} onClick={()=>nav('地图筛选')}><SlidersHorizontal/><span>{tr('筛选','Filter')}<En>Filter</En></span></button>{(topic||mine||author||sleuth||used.length>0)&&<button className="scope" title={tr('退出，回到全部作品','Leave, back to all books')} onClick={()=>reset(topic?'全球':region)}>{topic?tr('专题：','Topic: ')+topic.title:mine?word('我的书房'):author||sleuth?(thread?tr('红线：','Red thread: '):'')+(sleuth?sleuthName(sleuth):penName(author)):used.map(x=>word(x[1])).join(tr('、',', '))}<X/></button>}</div>
<aside ref={aside}>{b?<><div className="meta"><span>{group?<button onClick={()=>pick(null)}><X/>{group.name||placeName(pin.place)} · {works(list.length)}</button>:tr('档案　','Case ')+String(b.id).padStart(3,'0')}</span><div>{[-1,1].map(d=><button title={d===1?tr('下一案','Next case'):tr('上一案','Previous case')} key={d} onClick={()=>{step.d=d;select(list[(list.indexOf(b)+d+list.length)%list.length])}}>{d===1?<ChevronRight/>:<ChevronLeft/>}</button>)}</div></div>
<article key={b.id}><Art b={b}/><div className="title"><h1>{title(b)}<En>{b.en}</En></h1><button aria-pressed={!!store[b.id]?.want} title={store[b.id]?.want?tr('取消想读','Remove from to-read'):tr('加入想读','Add to to-read')} className={'ribbon '+(store[b.id]?.want?'saved':'')} onClick={()=>mark(b,'want')}><Bookmark fill={store[b.id]?.want?'currentColor':'none'}/></button>
</div><div className="by">{penName(b.author)}<En>{latin[b.author]}</En>　·　{b.year}</div>
<div className="place"><MapPin/>{b.continent==='南极洲'?tr('南极航迹（虚构）','Antarctic voyage (fictional)'):placeName(pin.place)} <span>·</span> {role(here.role).replace(/所在城市$/,'')}{['目录','二手'].includes(here.grade)&&tr('（待核）',' (unverified)')}</div>
{!town&&(cities[pin.place]||lead&&thread!==lead[1])&&<div className="ways">{cities[pin.place]&&<button className="street" onClick={()=>visit(pin.place)}><MapIcon/>{tr(pin.place+'街区图',placeName(pin.place)+' street map')}</button>}
{lead&&thread!==lead[1]&&<button className="trace" title={tr('用红线连起'+called(lead)+'的 '+spans[lead[0]][lead[1]]+' 处地点','Link the '+spans[lead[0]][lead[1]]+' places of '+called(lead)+' with red thread')} onClick={()=>trace(...lead)}><Spline/>{tr('红线连 '+spans[lead[0]][lead[1]]+' 地','Red thread')}</button>}</div>}
<div className="tags">{b.tags.map(t=><button key={t} onClick={()=>{nav('检索书库');search(tag(t))}}>{tag(t)}</button>)}</div>
<p>{intro(b)}</p>
<button className="primary" onClick={()=>open(b)}>{tr('查看档案','Open case file')} <ArrowRight/></button>
{region==='南极洲'&&available.some(x=>x.id===402)&&<button className="polar" onClick={()=>open(find(402))}>{tr('另读《The Dark》· 南极科考站','Also: The Dark, at a research station')} <ChevronRight/></button>}</article></>:<><h3>{tr('当前范围没有可定位的作品','No mapped books in this selection')}</h3><button className="primary" onClick={()=>reset()}>{tr('重置筛选','Reset filters')}</button><button onClick={()=>nav(shelf)}>{tr('查看本区书目','See the book list')}</button></>}</aside>
<div className="credit"><button onClick={()=>nav(shelf)}><BookOpen/>{shelfName} · {tr(available.length+' 部',available.length)}</button><button title={tr('地图说明','About the map')} onClick={()=>nav('地图说明')}><Info/>{tr('地图 '+pool.length+' 部',pool.length+' on map')}</button></div>
</main>
<footer><button onClick={()=>when(2025)}><CalendarDays/><span>{tr('出版年代','Published')}<En>Published</En></span> <strong>{until===2025?tr('全部年代','All years'):tr('至 '+until,'Up to '+until)}</strong></button>
<div className="slider" title={String(until)}><output>{until===2025?tr('全部年代','All years'):tr('至 '+until+' 年','Up to '+until)}</output><River until={until}/><input style={{translate:'0 '+bend(until)+'px'}} aria-label={tr('出版年份上限','Published up to')} type="range" min="1820" max="2025" value={until} onChange={e=>{when(+e.target.value);pick(null);fly(null)}}/>{[1820,1870,1900,1930,1960,1990,2025].map(y=><small key={y} title={tr(y+' 年的地图','Map of '+y)} onClick={()=>{when(y);pick(null);fly(null)}} style={{left:(y-1820)/205*100+'%'}}>{y}</small>)}</div>
<button className="dice" disabled={!pool.length} onClick={()=>{let opts=(town?available.filter(x=>points.some(p=>p.books.includes(x))):pool).filter(x=>x!==b);enter('');pick(null);fly(null);step.d=1;select(opts[Math.floor(Math.random()*opts.length)]||b,true)}}><Dices/><span>{tr('随机一案','Random Case')}<En>Random Case</En></span></button><Waves/></footer>
{(panel||detail)&&<Shade close={()=>nav('')}><section role="dialog" aria-modal="true" ref={page} onScroll={scroll.onScroll} key={pageKey}>
<div className="bar"><h2>{detail?tr('案件档案','Case File'):heading}<En>{detail?'Case File':tabNames[panel]}</En></h2><button title={tr('关闭','Close')} onClick={()=>detail?open(null):nav('')}><X/></button></div>
{detail?<><Art b={detail}/><h1>{title(detail)}<En>{detail.en}</En></h1>{draft(detail)&&<p className="origin">Our working title; we know of no published English translation.</p>}<p className="origin">{word(detail.continent)}{detail.country?' · '+country(detail.country):''}</p><button onClick={()=>{nav('检索书库');search(penName(detail.author))}}><span>{penName(detail.author)}<En>{latin[detail.author]}</En> · {detail.year}</span> <ChevronRight/></button><p>{intro(detail)||detail.tags.map(tag).join(' · ')}</p>
<div className="actions">{['want','done'].map((k,i)=><button className={store[detail.id]?.[k]?'sel':''} key={k} onClick={()=>mark(detail,k)}>{store[detail.id]?.[k]?<Check/>:<BookOpen/>}{i?tr('已读','Read'):tr('想读','To read')}</button>)}</div>{store[detail.id]&&<label className="note">{tr('读书笔记','Notes')}<textarea rows="3" maxLength="1000" placeholder={tr('记下猜到的凶手，或喜欢的一句话。只存在你的浏览器里。','Your guess at the culprit, or a line you liked. Kept only in your browser.')} value={store[detail.id].note||''} onChange={e=>mark(detail,'note',e.target.value)}/></label>}<div className="tags">{detail.tags.map(t=><button key={t} onClick={()=>{nav('检索书库');search(tag(t))}}>{tag(t)}</button>)}</div>{topics.filter(t=>t.books.some(x=>x.id===detail.id)).map(t=><button className="back" key={t.id} onClick={()=>{nav('专题');study(t)}}>{tr('收入专题《'+t.title+'》','In the topic “'+t.title+'”')}<ChevronRight/></button>)}<h3>{tr('地点与出处','Places & Sources')}<En>Places & Sources</En></h3>
{detail.scenes.map((s,i)=><div key={i} className="scene"><strong>{placeName(s.place)} · {kind(s.kind)}</strong><p>{role(s.role)}</p><div className="actions"><a href={s.url} target="_blank" rel="noreferrer">{tr(s.grade+'出处','Source: '+word(s.grade).toLowerCase())} <ExternalLink/></a>{s.lng&&<button onClick={()=>go(detail,s)}>{tr('地图定位','Show on map')} <MapPin/></button>}</div></div>)}<small>{tr('原文链接可能剧透。目录及二手场景待核。','Source links may contain spoilers. Places from catalogues and secondary sources are unverified.')}</small></>:panel==='地图筛选'?<>
<p>{tr('选中的条件会同时作用于地图和检索。','Filters apply to both the map and the search.')}</p>{filters}<h3>{tr('作家','Author')}<En>Author</En></h3><select aria-label={tr('按作家筛选','Filter by author')} value={author} onChange={e=>{who(e.target.value);pick(null);fly(null)}}><option value="">{tr('全部作家','All authors')}</option>{authors.map(a=><option key={a} value={a}>{penName(a)}</option>)}</select><h3>{tr('侦探','Detective')}<En>Detective</En></h3><select aria-label={tr('按侦探筛选','Filter by detective')} value={sleuth} onChange={e=>{shadow(e.target.value);pick(null);fly(null)}}><option value="">{tr('全部侦探','All detectives')}</option>{Object.keys(cases).map(d=><option key={d} value={d}>{sleuthName(d)}</option>)}</select><p><label><input type="checkbox" checked={include} onChange={()=>{extra(!include);pick(null)}}/> {tr('包含目录与二手资料的待核地点','Include unverified places from catalogues and secondary sources')}</label></p><button className="primary" onClick={()=>nav('')}>{tr('查看 '+pool.length+' 部作品','Show '+works(pool.length))}</button></>:panel==='地图说明'?<><button className="back" onClick={()=>{nav('');greet(true)}}><BookOpen/>{tr('再看一次功能简介','See the introduction again')}</button>{motion}{en?<><p>{books.length} books by {authors.length} authors and collectives. The map sorts them by where the story takes place, usually to the nearest city or town. The Antarctic voyage follows the ship’s positions given in An Antarctic Mystery; it is fictional and not for navigation. Book lists also include works without a reliable location. The number in a circle counts the different books nearby; click to zoom in and browse. Years are those of first publication or serialisation and may differ between editions.</p><p>By default the map uses only the novels themselves, authors and publishers as sources. Filter lets you add unverified places. Your study is kept in this browser; you can export a backup or copy a link.</p><p>Many Japanese and Chinese works have no published English translation. Their titles here are our own working titles, and the case file says so. The introductions are written by this site.</p><p>Geographic data: Natural Earth, Wikidata and <a href="https://www.geonames.org/">GeoNames</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, city points selected and translated). Illustrations are for atmosphere only.</p><p>London, Tokyo, Paris and Shanghai have street maps: zoom in and click “Streets” beside the circle, or open one from a book’s card. Streets, railways, water and parks come from <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> (ODbL) and show the city today. Only districts named by the text or the publisher are marked; the rest are listed as “somewhere in” the city.</p><p>Drag the timeline and the map changes with it: countries take the names of the day, railways and routes appear when they opened, along schematic lines. Mountains, deserts, sea depth and relief are from Natural Earth; forests are only indicative. Cities appear from their founding, under the names of the time, with dates from Wikidata, some approximate. Built-up areas are today’s and show only after 1990 when zoomed in. Historical borders are not drawn; modern borders show only after 1992 when zoomed in.</p></>:<><p>全库 {books.length} 部 · {authors.length} 位作家及创作团体。地图按故事地点分洲。地图点通常为城市或邻近城镇。南极航迹取自《冰斯芬克斯》原著船位，是虚构航程，不能用于导航。各洲书目也包含没有可靠坐标的作品。圆点数字是附近不同作品数，点击可放大并浏览。年份为参考出版或连载年份，不同版本可能有差异。</p><p>地图默认使用原著、作者与出版方资料。筛选可开启待核地点。书房标记保存在当前浏览器，可导出备份或复制链接带走。</p><p>地理数据 Natural Earth、Wikidata、<a href="https://www.geonames.org/">GeoNames</a>（<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>，选取城市点并翻译）。插画为氛围示意。</p><p>伦敦、东京、巴黎、上海有街区图，放大后点圆点旁的“街区图”，或从作品卡片进入。街道、铁路、水面与绿地来自 <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap 贡献者</a>（ODbL），是今天的样子。只标原文或出版方写明的街区，没写明的归在“只写到城市”。</p><p>拖动出版年代，地图会换成那个年代的样子：国名按当年的称呼，铁路、航线按开通年份出现，走向为示意。山脉、沙漠、海深与山影取自 Natural Earth，林地只标大致分布。城市按建城年份出现，改过名的写当时的名字，年份参考 Wikidata，少数为约数；城区范围是今天的，只在 1990 年以后、放大时显示。未画历史疆界；国界线只在 1992 年以后、放大时显示。</p></>}</>:panel==='专题'?reading?<Topic t={reading} find={find} read={open} back={()=>study(null)} showMap={()=>tour(reading)}/>:<TopicList topics={topics} open={study}/>:panel==='名侦探'&&dossier?<><div className="dossier"><Figure of={sleuthData[dossier].figure}/><div><h1>{sleuthName(dossier)}<En>{sleuthData[dossier].en}</En></h1><p>{tr(sleuthData[dossier].look,sleuthData[dossier].look_en)}</p><small><a href={sleuthData[dossier].url} target="_blank" rel="noreferrer">{tr('资料来源','Source')} <ExternalLink/></a></small></div></div>
{spans.侦探[dossier]>1&&<button className="primary" onClick={()=>trace('侦探',dossier)}><Spline/>{tr('用红线连起 '+spans.侦探[dossier]+' 处地点','Link '+spans.侦探[dossier]+' places with red thread')}</button>}<h3>{tr('登场作品','Cases')}<En>Cases</En> · {cases[dossier].length}</h3>{results(cases[dossier])}</>:panel==='我的书房'?<Shelf {...{store,books,update,results}} showMap={()=>{reset();only(true);const x=books.find(x=>store[x.id]);choose(x);show('')}}/>:panel==='目录'?[<button key="语言" className="result" onClick={()=>setLang(tr('en','zh'))}><Languages/><span lang={tr('en','zh-CN')}>{tr('English','中文')}</span><ChevronRight/></button>].concat(tabs.map((t,i)=><button key={t} className="result" onClick={()=>nav(i?t:'')}><Icon of={tabIcons[t]}/><span>{word(t)}<En>{tabNames[t]}</En></span><ChevronRight/></button>),motion,<button key="简介" className="result" onClick={()=>{nav('');greet(true)}}><Info/><span>{tr('功能简介','Guide')}<En>Guide</En></span><ChevronRight/></button>):<>
<input autoFocus className="field" placeholder={tr('试试「孤岛」「数学老师」「贝克街」','Try “locked room”, “Christie” or “Baker Street”')} value={query} onChange={e=>search(e.target.value)}/>
{searching&&<>{filters}<div className="actions sort"><small>{tr('排序','Sort')} <En>Sort</En></small>{['默认','最早','最新'].map(o=><button key={o} aria-pressed={order===o} className={order===o?'sel':''} onClick={()=>sort(o)}>{word(o)}</button>)}{pool.length>0&&used.length>0&&<button onClick={()=>nav('')}><MapPin/>{tr('在地图上看','Show on map')}</button>}</div></>}
{panel==='作家档案'?<>{!query&&<div className="lineup">{sleuths.map(d=><button key={d.name} onClick={()=>meet(d.name)}><Figure of={d.figure}/><span>{sleuthName(d.name)}</span></button>)}</div>}{authors.filter(a=>matchAuthor(a,query)).map(a=><details key={a}><summary>{penName(a)}<En>{latin[a]}</En>　·　{works(books.filter(x=>x.author===a).length)}</summary>{spans.作家[a]>1&&<button className="back" onClick={()=>trace('作家',a)}><Spline/>{tr('用红线连起 '+spans.作家[a]+' 处地点','Link '+spans.作家[a]+' places with red thread')}</button>}{results(books.filter(x=>x.author===a))}</details>)}</>:<><p>{tr(filtered.length+' 部作品',works(filtered.length))} {panel===shelf?tr('· 含未定位作品','· including books not on the map'):''} {panel==='虚构之地'?tr('· 小说中的场景与代称','· settings and disguised places from the novels'):''}</p>{results(filtered)}</>}</>}
</section></Shade>}
{gift&&<div className="toast" role="alertdialog" aria-label={tr('并入书房','Add to My Study')}><span>{Object.keys(gift).length?tr('链接里有 '+Object.keys(gift).length+' 部作品，要并入你的书房吗？','This link holds '+works(Object.keys(gift).length)+'. Add to your study?'):tr('这个书房链接里没有可识别的作品。','No recognisable books in this link.')}</span>{Object.keys(gift).length>0&&<button className="primary" onClick={()=>{update(shelfStore.merge(store,gift));drop();nav('我的书房')}}>{tr('并入','Add')}</button>}<button onClick={drop}>{tr('不用了','No thanks')}</button></div>}
{asking&&<Language close={()=>ask(false)}/>}
{hello&&!gift&&!asking&&<Welcome close={()=>greet(false)}/>}
{warning&&<div className="toast" role="status"><span>{warning}</span><button title={tr('知道了','Dismiss')} onClick={()=>warn('')}><X/></button></div>}
</div>}
createRoot(document.getElementById('root')).render(<App/>)
