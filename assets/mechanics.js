import {mediaLinks} from './media.js'
// Each study pairs an original schematic with an independent prototype exercise.
const ink='#202e50',blue='#3461ec',red='#f06648',green='#22a37e',gold='#ffbc46',white='#fff'
const rect=(x,y,w,h,c=white,r=6)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const path=(d,c,w=5)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
const label=(x,y,t,c=ink,size=14)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${c}" font-size="${size}" font-weight="800">${t}</text>`
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const house=x=>rect(x,61,59,54,'#fff2cb',1)+path('M'+(x-2)+' 61l31-23 32 23',red,10)+rect(x+10,76,12,17,ink,2)+rect(x+35,76,12,17,ink,2)
const drawings={
  2198150:on=>rect(0,97,320,63,'#b8dd92')+rect(34,54,252,54,'#cb9972')+repeat(9,i=>rect(35+i*28,43,20,21,'#ebc69a',2))+rect(34,62,252,8,'#efc69b')+(on?path('M160 108V88',ink,39)+rect(140,90,40,21,ink,0)+path('M160 165V110','#ffe3b0',40):path('M160 165V135','#ffe3b0',40)),
  1291340:on=>rect(0,98,320,62,'#7bc9ed')+rect(87,108,on?146:87,14,ink)+house(101)+(on?house(160)+rect(150,63,20,52,'#fff2cb',0):'')+repeat(4,i=>rect(43+i*63,135,35,3,white)),
  287980:on=>path('M55 106L157 40 265 106',blue,8)+(on?path('M55 106H265',red,8):'')+[[55,106],[157,40],[265,106]].map(([x,y],i)=>dot(x,y,19,ink)+dot(x,y,15,white)+label(x,y+5,'ABC'[i])).join(''),
  1455840:on=>[116,204].map((x,i)=>`<g transform="translate(${x} 80)"><polygon fill="${i?'#9cc955':'#60b980'}" points="0,-49 42,-24 42,24 0,49 -42,24 -42,-24"/>`+path(i?(on?'M-42 0H42':'M-21 -36L21 36'):'M-42 0H42',blue,13)+'</g>').join(''),
  736260:on=>dot(104,53,23,on?ink:blue)+rect(193,30,46,46,on?blue:ink)+label(on?216:104,21,'▼',blue)+[on?'BOX':'ORB','IS','YOU'].map((s,i)=>rect(48+i*77,95,70,36)+label(83+i*77,119,s)).join(''),
  590380:on=>repeat(10,i=>rect(31+i%5*52,25+Math.floor(i/5)*55,48,50))+rect(246,88,34,33,green)+dot(55,on?50:105,17,red)+path(on?'M77 50H260l-10 -9m10 9-10 9':'M77 105H260l-10 -9m10 9-10 9',red),
  2379780:on=>['4',on?'+3':'×2',on?'×2':'+3',on?'14':'11'].map((s,i)=>rect(24+i*71,44,59,72,[ink,blue,red,green][i])+label(54+i*71,88,s,white,23)).join('')+label(160,138,on?'(4 + 3) × 2':'(4 × 2) + 3'),
  646570:on=>repeat(on?4:5,i=>rect((on?58:33)+i*52,33,45,73,i?white:blue)+label((on?80:55)+i*52,78,i?'·':'◆',i?ink:white,25))+label(160,134,on?'1 / 4   ·   25%':'1 / 5   ·   20%'),
  400:on=>rect(149,12,22,136,ink)+rect(105,42,14,76,blue)+rect(203,42,14,76,red)+dot(on?262:55,80,15,gold)+path(on?'M221 80h18l-7 -7m7 7-7 7':'M75 80h18l-7 -7m7 7-7 7',ink),
  322500:on=>repeat(7,i=>rect(22+i*40,25,2,110,'#c2cde1'))+dot(91,on?51:98,16,blue)+repeat(3,i=>rect((on?122:215)+i*21,94,15,8,red))+label(236,47,on?'STEP':'PAUSE'),
  1794680:on=>dot(on?180:90,80,66,'#aecaff')+dot(on?180:90,80,18,blue)+dot(230,80,12,on?gold:red)+(on?path('M200 80H220',white,6):'')+dot(265,45,10,red),
  504230:on=>rect(0,108,108,52,ink)+rect(212,85,108,75,ink)+(on?path('M85 70L217 43','#80abff',10):'')+dot(on?225:85,on?41:70,15,on?red:blue)+label(152,28,on?'0 charges':'1 charge')
}
const studies=await fetch('assets/mechanics.json').then(response=>response.json())
const grid=document.querySelector('#studies')
const escape=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
function diagram(study,on){
  const alt=escape(on?study.after:study.before)
  return `<svg viewBox="0 0 320 160" role="img" aria-label="${alt}">${drawings[study.diagram](on)}</svg>`
}
if(grid){
  for(const study of studies.slice(0,grid.classList.contains('full')?studies.length:3)){
    const {game,id,name,action,before,after,lesson,steam}=study
    const card=document.createElement('article')
    card.id='study-'+id
    const reference=steam?`<a href="https://store.steampowered.com/app/${encodeURIComponent(steam)}/">${escape(game)} ↗</a>`:`<small>${escape(game)}</small>`
    card.innerHTML=`<div class="diagram">${diagram(study,false)}</div><div class="explain">${reference}<h3>${escape(name)}</h3><p aria-live="polite">${escape(before)}</p><button class="btn">${escape(action)}</button><p>${escape(lesson)}</p><div class="extras"></div><a href="ideas.html?game=${encodeURIComponent(id)}">Try a challenge →</a></div>`
    mediaLinks(card.querySelector('.extras'),study)
    let on=false
    card.querySelector('button').onclick=e=>{
      on=!on
      card.querySelector('.diagram').innerHTML=diagram(study,on)
      card.querySelector('p').textContent=on?after:before
      e.currentTarget.textContent=on?'Reset example':action
    }
    grid.append(card)
    if(String(id)===new URLSearchParams(location.search).get("study"))card.scrollIntoView()
  }
}

const generator=document.querySelector('#challenge')
if(generator){
  // Optional second-round rules keep repeated draws on the same mechanic distinct.
  const styles=['cut paper','chunky pixels','ink sketches','clay miniatures','neon outlines','wooden toys']
  const limits=['Use only three colors and a distinct shape for each state.','Teach the first move without text.','Show feedback through movement and symbols alone.','Fit the entire level on a single portrait screen.','Use a single sound cue to mark progress and pair it with a visual cue.']
  const query=new URLSearchParams(location.search)
  generator.innerHTML=`<div class="filters"><select aria-label="Choose a mechanic"><option value="">Random mechanic</option>${studies.map(s=>`<option value="${escape(s.id)}">${escape(s.name)} · ${escape(s.game)}</option>`).join('')}</select><button class="btn primary">Generate challenge ↻</button></div><article></article>`
  const select=generator.querySelector('select'),brief=generator.querySelector('article')
  const find=id=>studies.find(s=>s.id===id)
  const pick=arr=>Math.floor(Math.random()*arr.length)
  let last
  function generate(initial=false){
    const specified=initial&&find(query.get('game'))
    if(specified)select.value=specified.id
    const pool=studies.filter(s=>s!==last?.study)
    const study=find(select.value)||pool[pick(pool)]||studies[0]
    const {game:name,id,name:mechanic,title,goal,rule,constraint,start}=study
    let style=specified&&styles[query.get('style')]||styles[pick(styles)]
    let limit=specified&&limits[query.get('limit')]||limits[pick(limits)]
    if(last?.study===study&&limit===last.limit)limit=limits[(limits.indexOf(limit)+1)%limits.length]
    const twist=specified&&query.get('twist')==='1'?1:specified?0:last?.study===study?1-last.twist:pick([0,1])
    const extra=twist?study.second:study.first
    last={study,limit,twist}
    const url=new URL(location.href)
    url.search=new URLSearchParams({game:id,twist,style:styles.indexOf(style),limit:limits.indexOf(limit)})
    history.replaceState(null,'',url)
    brief.innerHTML=`<div class="diagram">${diagram(study,true)}</div><div class="explain"><a href="mechanics.html#study-${escape(id)}">${escape(mechanic)} · ${escape(name)} ↗</a><h2>${escape(title)}</h2><p>${escape(goal)}</p><h3>Core rules</h3><p>${escape(rule)} ${escape(constraint)}</p><h3>Second round</h3><p>${escape(extra)}</p><h3>Creative constraint</h3><p>Build the scene with ${style}. ${limit}</p><h3>First prototype</h3><p>${escape(start)}</p><button class="btn">Copy brief</button> <button class="btn">Copy link</button><small role="status"></small></div>`
    brief.querySelectorAll('button').forEach((btn,i)=>btn.onclick=async()=>{
      const text=i?url.href:[title,mechanic,goal,rule,constraint,extra,style,limit,start,url.href].join('\n')
      try{await navigator.clipboard.writeText(text);brief.querySelector('small').textContent='Copied'}
      catch{window.prompt('Copy this text',text)}
    })
  }
  generate(true)
  select.onchange=generator.querySelector('button').onclick=()=>generate()
}
