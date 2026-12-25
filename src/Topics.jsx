import React from 'react'
import {MapPin,ChevronRight,ChevronLeft,ExternalLink} from 'lucide-react'
import Art from './Art'
import {En} from './English'
import {tr} from './lang'
import {title,author} from './text'

export function TopicList({topics,open}){
 return <><p>{tr('按套路、年代和风貌挑出的小专题，会不时添新。梗概都不透露结局。','Short selections by trope, period and mood, added to from time to time. None of the notes give away an ending.')}</p>{topics.map(t=><button className="topic" key={t.id} onClick={()=>open(t)}><Art scene={t.cover}/><strong>{t.title}<En>{t.en}</En></strong><p>{t.lead}</p><small>{tr(t.books.length+' 部作品 · '+t.year+' 年的地图',t.books.length+' works · map of '+t.year)}</small></button>)}</>
}
export function Topic({t,find,read,showMap,back}){
 const located=t.books.filter(x=>find(x.id).scenes.some(s=>s.lng!=null&&['原著','出版方'].includes(s.grade))).length
 return <><button className="back" onClick={back}><ChevronLeft/>{tr('全部专题','All topics')}</button><Art scene={t.cover}/><h1>{t.title}<En>{t.en}</En></h1><p className="lead">{t.lead}</p>{t.text.map((p,i)=><p key={i}>{p}</p>)}
 <button className="primary" onClick={showMap}><MapPin/>{tr('打开 '+t.year+' 年的专题地图','Open the topic map, '+t.year)}</button><p><small>{tr(located+' 部有可靠地点，会出现在地图上；其余发生在虚构之地。',located+' have a reliable location and appear on the map; the rest take place in imagined places.')}</small></p>
 <h3>{tr('时代与风貌','Period & Mood')}<En>Period & Mood</En></h3>{t.scenes.map(s=><div className="era-note" key={s.title}><strong>{s.title}</strong><p>{s.text}</p><a href={s.url} target="_blank" rel="noreferrer">{tr('资料：','Source: ')}{s.source} <ExternalLink/></a></div>)}
 <h3>{tr('书单','Reading List')}<En>Reading List</En></h3>{t.books.map(x=>{const b=find(x.id);return <button className="result" key={x.id} onClick={()=>read(b)}><Art b={b}/><div><strong>{title(b)}</strong><En>{b.en}</En><small>{author(b.author)} · {b.year}</small><p>{x.note}</p></div><ChevronRight/></button>})}</>
}
