import React from 'react'
import {scenes} from './scenes'

// 先看具体地点，再看国家，最后按大洲兜底
const places={伦敦:'london',巴黎:'paris',纽约:'city',底特律:'city',芝加哥:'city',洛杉矶:'california',旧金山:'california',悉尼:'sydney',里约热内卢:'rio',马瑙斯:'jungle',帕拉州:'jungle',奥布阿西:'westafrica',埃尔查尔滕:'andes',珀斯:'pacific',开普敦:'cape',艾克斯莱班:'alps',
 北京:'gate',昌平:'gate',三河:'gate',开封:'gate',长安:'gate',沈阳:'dongbei',哈尔滨:'dongbei',满洲:'dongbei',东北:'dongbei',成都:'southwest',重庆:'southwest',丽江:'southwest',云南:'southwest',西藏:'plateau',拉萨:'plateau',珠穆朗玛峰:'plateau',新疆:'steppe',
 埃及:'egypt',东方快车:'train',蓝色列车:'train',墨西哥城:'mexico',新奥尔良:'caribbean',檀香山:'pacific',加拿大北极地区:'arctic',加拿大西北地区:'arctic',道森城:'arctic',黄刀镇:'arctic',丘吉尔镇:'arctic',育空:'arctic',安克雷奇:'arctic',布鲁克斯山脉:'arctic',努克:'arctic',朗伊尔城:'arctic',巴伦支堡:'arctic',凯于图凯努:'arctic',白令海:'ice',
 北方小城:'dongbei',北方石油城:'dongbei',千山:'dongbei',长江三峡:'southwest',霍邑:'gate',兰坊:'gate',北州:'gate',上海:'shikumen',天津:'shikumen',扬州:'jiangnan',南京:'jiangnan',南昌:'jiangnan',台州:'jiangnan',腾冲:'southwest',汉中:'gate',永济:'gate',香港:'harbor',敦煌:'steppe',吐鲁番:'steppe',
 意大利北部:'italy',伦纳普附近农舍:'nordic',瑞士山区:'alps',格朗迪埃庄园:'france',地铁扶梯:'london',马拉喀什:'maghreb',加勒比地区:'caribbean',喜马拉雅山麓:'plateau'}
const countries={英国:'britain',英国属地马恩岛:'britain',爱尔兰:'britain',法国:'france',摩纳哥:'france',西班牙:'iberia',葡萄牙:'iberia',意大利:'italy',希腊:'greece',瑞士:'alps',荷兰:'canal',比利时:'canal',丹麦:'canal',
 德国:'mitteleuropa',捷克:'mitteleuropa',波兰:'mitteleuropa',斯洛伐克:'mitteleuropa',瑞典:'nordic',挪威:'nordic',芬兰:'nordic',冰岛:'iceland',俄罗斯:'russia',乌克兰:'russia',拉脱维亚:'russia',
 日本:'japan',韩国:'korea',朝鲜:'korea',中国西藏:'plateau',阿富汗:'steppe',缅甸:'seasia',委内瑞拉:'andes',马里:'westafrica',刚果共和国:'westafrica',刚果民主共和国:'westafrica',加蓬:'westafrica',贝宁:'westafrica',法属圭亚那:'jungle','格陵兰（丹）':'arctic',安哥拉:'westafrica',蒙古:'steppe',吉尔吉斯斯坦:'steppe',哈萨克斯坦:'steppe',乌兹别克斯坦:'steppe',印度:'southasia',巴基斯坦:'southasia',斯里兰卡:'southasia',
 老挝:'seasia',泰国:'seasia',越南:'seasia',菲律宾:'seasia',马来西亚:'seasia',新加坡:'seasia',印度尼西亚:'seasia',柬埔寨:'seasia',埃及:'egypt',阿尔及利亚:'maghreb',摩洛哥:'maghreb',南非:'savannah',
 加纳:'westafrica',尼日利亚:'westafrica',加拿大:'canada',美国:'frontier',墨西哥:'mexico',危地马拉:'mexico',巴西:'rio',阿根廷:'pampas',乌拉圭:'pampas',秘鲁:'andes',玻利维亚:'andes',智利:'andes',厄瓜多尔:'andes',哥伦比亚:'andes',
 澳大利亚:'outback',新西兰:'pacific',斐济:'pacific'}
// 中国作品多为虚构地点，按时代和题材区分
const themes=[['山庄雪山','plateau'],['孤岛海岛渔村海边','harbor'],['校园大学','campus'],['汉代三国唐代宋代明代清代南唐清末公案武侠','gate'],['晚清民国租界','shikumen'],['东北工厂','dongbei'],['丛林寨子','jungle'],['家族村庄乡村小镇小城','jiangnan']]
const chinese=b=>b.country==='中国香港'?'harbor':b.country==='中国台湾'?'taipei':themes.find(([k])=>b.tags.some(t=>k.includes(t)))?.[1]||'block'
// 日本作品同理：先看题材，再看年代
const wa=[['山庄雪山雪地冬季','lodge'],['孤岛海岛','isle'],['校园大学','campus'],['村庄民俗乡村家族传说','village'],['江户明治','japan']]
const japanese=b=>wa.find(([k])=>b.tags.some(t=>k.includes(t)))?.[1]||(b.year<1946?'taisho':b.tags.some(t=>'都市社会派刑警私家侦探铁路记者金融职场'.includes(t))?'tokyo':'japan')
const continents={欧洲:'britain',亚洲:'mideast',非洲:'savannah',北美洲:'caribbean',南美洲:'jungle',大洋洲:'pacific',南极洲:'ice'}

export const sceneOf=b=>{
 const hit=b.scenes.map(s=>places[s.place]).find(Boolean)
 return hit||(b.country==='日本'?japanese(b):b.country!=='中国西藏'&&b.country.startsWith('中国')?chinese(b):countries[b.country]||continents[b.continent])
}
export default function Art({b,scene=sceneOf(b)}){
 const {sun:[cx,cy],d}=scenes[scene]
 return <svg aria-hidden="true" className="art" data-scene={scene} viewBox="0 0 288 126" stroke="currentColor" strokeWidth="1.45" fill="none" strokeLinecap="round" strokeLinejoin="round">
  <circle cx={cx} cy={cy} r="8" fill="var(--accent)" stroke="none"/>
  <path d="M2 115h284"/>
  {d.map((p,i)=>p[0]==='!'?<path key={i} d={p.slice(1)} fill="var(--paper)"/>:<path key={i} d={p}/>)}
 </svg>
}
