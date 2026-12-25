import React from 'react'

// Shared skyline, drawn at the card's display size with a single ink stroke.
function Walker(){
 return <g fill="var(--paper)">
  <path d="m85 52 7 4 2-5 4 1-1-4 1-5-11 2zM80 47l23-6-6-1-4-7-10 3 1 9"/>
  <path d="m78 91-10 18 9 3 3 3H62l6-12 5-17m10 4 16 25 10-4-1-2-7 1-10-29"/>
  <path d="M101 66 98 55 84 50 69 78C62 89 55 85 42 99c13-4 17 9 33 6l10 1 14-43"/>
  <path d="m89 55 6 6-12 16 3 3" fill="none"/>
 </g>
}
function London(){return <>
 <path d="M119 105h18v-6h7v6h9V89l2-6 2 6h8l2-6 2 6v12h21l2-6 2 6h15V87l2-7 2 7h8l2-7 2 7v14h13V62h17v42l21-2M236 62h21l-4-6-6.5-26-6.5 26zM247 29V24m-8 56h15"/>
 <circle cx="246.5" cy="71" r="5"/><path d="M246.5 68v3l2 1"/>
 <path d="M26 115v-8l2-3V57l-3-2-3-13h14l-3 13-3 2v47l2 3v8M20 42l9-6 9 6m-9-6v-3M25 54h8"/>
 <Walker/>
 </>}
function Japan(){return <>
 <path d="M5 104q36-4 90-51l15 12 7-2q32 29 76 35m-126-23 21-6-1 7 13-8 18 5"/>
 <path d="M160 114V71h7v43m69 0V71h7v43m-89-43h94m-97-9q49 8 99 0l-4 6q-44 7-91 0zM155 81h93m-50-9v9h6v-9"/>
 <Walker/>
 </>}
function Harbor(){return <>
 <path d="M3 96h18V75h9v14h11V65h12v13h9V45l11 10v32h6V70h9v20h16V61h11v35h13m117 0h9V65h9v31h18M39 105h30m21 3h30m127-3h17M66 48V34"/>
 <path d="M134 93q47 12 109-1l-13 17h-83zM190 98V36q-9 35-40 48l40 1m6-37q18 28 36 34l-36 4zM190 35l-14 3 14 4"/>
 </>}
function Coast(){return <>
 <path d="M6 101c32 0 45-10 61-10l39-16h56l22 13 30 2 31 11h34M99 75V56l18-14 18 14v18m-28-1v-9h8v9m7-16h5v5h-5zM144 75l4-28h11l4 28m-17-28h15l-2-9h-11zM144 38l9-7 9 7m-9-7v-4m12 16 66-9M27 109h31m12-7h19m24 5h58m30 1h22"/>
 </>}
function Paris(){return <>
 <path d="M122 107h41V94h18v10h23m49 0h24V91h7M196 104c21-21 28-49 30-80 2 31 9 59 31 80h-12q-19-33-38 0zM203 91h46m-38-17h30m-21-20h12"/>
 <Walker/>
 </>}
function City(){return <>
 <path d="M12 107h42m63 0h14V83h8v-7h12v19h9V66h13v21h10V53h6V42h4V29m0 13h4v11h6v43h10V74h17v20h6V60h14v39h10V81h8v26h13m-107 0h33"/>
 <Walker/>
 </>}
function Ice(){return <>
 <path d="M5 91l31-21 12 7 17-4 12 11 17 2m94-7 13-8 11 3 26-21 47 33m-62-20 8 1 7-6 6 7 4-6M6 101h54l11 4h28m120-2h42m-78 5h22"/>
 <path d="M69 89l132-3-13 14H87zM114 88V28l-30 53h30m2-49q22 15 36 48h-36m42 7V49l22 31h-22M114 28l12 3-12 4"/>
 </>}
function Savannah(){return <>
 <path d="M4 103Q40 93 90 101T190 99Q224 85 284 94M8 83l25-9 18 2 35-12 33 13m67-4 28-8 18 5 20-3 31 10"/>
 <path d="M139 101q7-33-22-42l-22-1q-20-4-3-12 10-4 20-5 10-13 30-9 14-4 25 7 16 0 24 7 33 12-8 13h-17q-20 10-20 42m-17-42 13 15 12-15zM39 109h26m116-3h23"/>
 </>}
export default function Art({b}){
 const cities=b.scenes.map(s=>s.place)
 const View=b.continent==='南极洲'?Ice:b.continent==='非洲'?Savannah:b.continent==='南美洲'?City:cities.includes('伦敦')?London:cities.includes('巴黎')?Paris:
  /岛|山庄|宅|庄园/.test(b.title)?Coast:b.region==='日本'?Japan:
  b.region==='中国'?Harbor:cities.includes('纽约')?City:Coast
 return <svg aria-hidden="true" className="art" viewBox="0 0 288 126" stroke="currentColor" strokeWidth="1.45" fill="none" strokeLinecap="round" strokeLinejoin="round">
  <circle cx={View===Savannah?221:View===Harbor?136:170} cy="38" r="8" fill="var(--accent)" stroke="none"/>
  <path d="M2 115h284M116 34q4-1 7 2 1-4 6-5m2-9q4-1 6 2 2-4 6-4"/>
  <View/>
 </svg>
}
