// 时间轴画成一条河：从左往右流，河面宽窄是那几年的作品多少。
import React from 'react'
import books from './books.json'
const from=1820,to=2025,H=48,years=Array.from({length:to-from+1},(_,i)=>from+i)
const count=years.map(y=>books.filter(b=>b.year===y).length)
// 前后几年匀一匀，河岸才平缓
const flow=years.map((_,i)=>{let sum=0,all=0;count.forEach((n,j)=>{const k=Math.exp(-(((i-j)/7)**2));sum+=n*k;all+=k});return (sum/all)**.7})
const most=Math.max(...flow),half=i=>1+7*flow[i]/most
// 河心线离中线多远，圆点也沿着它走
export const bend=y=>{const t=(y-from)/(to-from);return 6.4*Math.sin(t*27+.6)*(.72+.28*Math.sin(t*6.3+1))}
const X=y=>(y-from)/(to-from)*1000
const line=(ys,off)=>ys.map(y=>`${X(y).toFixed(1)} ${(H/2+bend(y)+off(y-from)).toFixed(2)}`).join('L')
const bank=[line(years,i=>-half(i)),line(years,half)]
const water='M'+bank[0]+'L'+line([...years].reverse(),half)+'Z'
// 河面上几段顺流的水纹
const ripples=[[1893,1903,-.3],[1922,1937,.3],[1931,1941,-.35],[1957,1968,.1],[1984,1999,-.4],[1991,2008,.35],[2004,2019,-.05]]
 .map(([a,b,k])=>'M'+line(years.slice(a-from,b-from+1),i=>half(i)*k)).join('')
const Stream=props=><svg className="stream" viewBox={`0 0 1000 ${H}`} preserveAspectRatio="none" aria-hidden="true" {...props}><path className="water" d={water}/><path className="edge" d={'M'+bank[0]+'M'+bank[1]}/><path className="ripple" d={ripples}/></svg>
export default function River({until}){
 const part=(until-from)/(to-from)*100
 return <><Stream/><div style={{width:part+'%'}}>{part>0&&<Stream style={{width:1e4/part+'%'}}/>}</div></>
}
// 页脚的远处水波，和页头的山脉呼应
const wave=(y,h,l,x)=>{let d=`M${-x} ${y}q${l/4} ${-h} ${l/2} 0`;for(let i=-x+l/2;i<1500;i+=l/2)d+=`t${l/2} 0`;return d}
export const Waves=()=><svg className="ridge waves" viewBox="0 0 1440 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{[wave(16,9,360,40),wave(40,11,470,210),wave(63,9,410,120)].map(d=><g key={d}><path d={d+'V80H0Z'}/><path className="edge" d={d}/></g>)}</svg>
