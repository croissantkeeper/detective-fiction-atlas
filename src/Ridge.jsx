import React from 'react'

// 顶栏背后的远山，三层由淡到深，只作衬底。
const far='M0 50L70 34L120 43L210 17L262 33L318 22L402 46L486 27L540 38L628 12L700 34L760 25L842 45L930 20L984 34L1060 15L1140 41L1212 26L1290 44L1366 21L1440 40'
const mid='M0 62L88 47L150 56L236 36L300 53L384 42L470 60L566 39L640 54L716 44L800 61L884 41L958 56L1040 37L1118 55L1196 45L1280 60L1362 40L1440 55'
const near='M0 70L120 60L220 67L340 55L450 68L590 58L700 67L830 57L950 68L1080 56L1200 67L1330 58L1440 66'
export default function Ridge(){
 return <svg className="ridge" viewBox="0 0 1440 72" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="412" cy="20" r="8"/>
 {[far,mid,near].map(d=><g key={d}><path d={d+'V72H0Z'}/><path className="edge" d={d}/></g>)}
 <path className="edge" d="M1052 24q5-5 9 0q4-5 9 0M1078 16q4-4 7 0q3-4 7 0"/></svg>
}
