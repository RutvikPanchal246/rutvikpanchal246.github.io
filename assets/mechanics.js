// Each study pairs an original schematic with an independent prototype exercise.
const ink='#202e50',blue='#3461ec',red='#f06648',green='#22a37e',gold='#ffbc46',white='#fff'
const rect=(x,y,w,h,c=white,r=6)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const path=(d,c,w=5)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
const label=(x,y,t,c=ink,size=14)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${c}" font-size="${size}" font-weight="800">${t}</text>`
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const house=x=>rect(x,61,59,54,'#fff2cb',1)+path('M'+(x-2)+' 61l31-23 32 23',red,10)+rect(x+10,76,12,17,ink,2)+rect(x+35,76,12,17,ink,2)
const studies=[
  ['Tiny Glade',2198150,'Contextual building','Draw a path','A wall blocks the route.','The crossing turns into an arch.','Let two ordinary tools create a third result when their shapes intersect.',
    on=>rect(0,97,320,63,'#b8dd92')+rect(34,54,252,54,'#cb9972')+repeat(9,i=>rect(35+i*28,43,20,21,'#ebc69a',2))+rect(34,62,252,8,'#efc69b')+(on?path('M160 108V88',ink,39)+rect(140,90,40,21,ink,0)+path('M160 165V110','#ffe3b0',40):path('M160 165V135','#ffe3b0',40)),
    'Canal cutter','Connect three dry gardens to one spring with four canal strokes.','Draw across a bank to form a sluice. Crossing an older canal splits the flow equally.','Each garden needs at least one unit of the four-unit water supply.','Draw a bank, a spring and one garden. Detect a crossing and show a sluice before simulating flow.'],
  ['Townscaper',1291340,'Neighbor rules','Add a neighbor','A single block stands over water.','The shared edge becomes a continuous façade.','Recalculate just the nearby edges after each placement. One simple input can produce many silhouettes.',
    on=>rect(0,98,320,62,'#7bc9ed')+rect(87,108,on?146:87,14,ink)+house(101)+(on?house(160)+rect(150,63,20,52,'#fff2cb',0):'')+repeat(4,i=>rect(43+i*63,135,35,3,white)),
    'Rooftop radio','Link two radio towers using six rooftop tiles.','Adjacent tiles grow a shared antenna. A tile with three neighbors becomes a relay.','The signal needs one relay and an unbroken line of neighbors.','Start with a five-by-five grid. Highlight shared edges and count neighbors after each click.'],
  ['Mini Metro',287980,'Network routing','Add a shortcut','Trips from A to C pass through B.','A direct route removes a transfer.','Make a bottleneck visible before offering another connection.',
    on=>path('M55 106L157 40 265 106',blue,8)+(on?path('M55 106H265',red,8):'')+[[55,106],[157,40],[265,106]].map(([x,y],i)=>dot(x,y,19,ink)+dot(x,y,15,white)+label(x,y+5,'ABC'[i])).join(''),
    'Midnight mail','Deliver five letters across four islands before the sixth ferry departure.','Each ferry carries two letters. A transfer consumes a departure.','Build only three permanent links and one temporary shortcut.','Use four dots and draggable lines. Animate one letter and count transfers.'],
  ['Dorfromantik',1455840,'Edge matching','Rotate tile','The river ends against an empty edge.','A turn connects both blue edges.','Preview the consequence of a rotation before the player commits.',
    on=>[116,204].map((x,i)=>`<g transform="translate(${x} 80)"><polygon fill="${i?'#9cc955':'#60b980'}" points="0,-49 42,-24 42,24 0,49 -42,24 -42,-24"/>`+path(i?(on?'M-42 0H42':'M-21 -36L21 36'):'M-42 0H42',blue,13)+'</g>').join(''),
    'Patchwork power','Light four cabins by rotating a set of wire tiles.','Touching copper edges conduct power. A mismatched edge stops the current.','Use eight turns or fewer. Tiles cannot move.','Build three rotatable tiles and test the edge pair after every quarter turn.'],
  ['Baba Is You',736260,'Editable rules','Swap the subject','The rule assigns control to the circle.','The square now receives the same input.','Treat a rule as an object the player can manipulate.',
    on=>dot(104,53,23,on?ink:blue)+rect(193,30,46,46,on?blue:ink)+label(on?216:104,21,'▼',blue)+[on?'BOX':'ORB','IS','YOU'].map((s,i)=>rect(48+i*77,95,70,36)+label(83+i*77,119,s)).join(''),
    'Switchboard','Move a parcel onto the marked dock in ten inputs.','Swap the MOVE token between a conveyor and a crane. Only its owner responds to arrow keys.','Swaps cost one input and the crane cannot cross a conveyor.','Show the active token above two pieces. Route one arrow key to the tagged piece.'],
  ['Into the Breach',590380,'Telegraphed attacks','Push the attacker','The red line predicts a hit.','Displacement redirects the strike into empty space.','Reveal intent early so moving an enemy can be as useful as attacking it.',
    on=>repeat(10,i=>rect(31+i%5*52,25+Math.floor(i/5)*55,48,50))+rect(246,88,34,33,green)+dot(55,on?50:105,17,red)+path(on?'M77 50H260l-10 -9m10 9-10 9':'M77 105H260l-10 -9m10 9-10 9',red),
    'Storm shepherd','Protect two windmills for five turns.','Clouds mark a lightning row before each strike. Push one cloud one cell before lightning lands.','A windmill breaks after one hit. Clouds cannot overlap.','Use a four-by-four board. Draw one forecast, apply a push and resolve the new row.'],
  ['Balatro',2379780,'Modifier order','Reverse order','Double first, then add three.','Adding before doubling gives a larger result.','Show intermediate values so players can reason about combinations.',
    on=>['4',on?'+3':'×2',on?'×2':'+3',on?'14':'11'].map((s,i)=>rect(24+i*71,44,59,72,[ink,blue,red,green][i])+label(54+i*71,88,s,white,23)).join('')+label(160,138,on?'(4 + 3) × 2':'(4 × 2) + 3'),
    'Signal kitchen','Tune a radio signal from 3 to exactly 20.','Run each module once, from left to right. Modules add 2, double, or add 10.','An overloaded signal above 20 resets the chain.','Make three draggable modules and display the running value after each one.'],
  ['Slay the Spire',646570,'Deck consistency','Remove a blank','One shield in five cards gives a 20% chance.','A smaller deck raises the next-draw chance to 25%.','Make removal a meaningful reward by showing what becomes more likely.',
    on=>repeat(on?4:5,i=>rect((on?58:33)+i*52,33,45,73,i?white:blue)+label((on?80:55)+i*52,78,i?'·':'◆',i?ink:white,25))+label(160,134,on?'1 / 4   ·   25%':'1 / 5   ·   20%'),
    'Pocket rescue','Collect three rescue signals in eight draws.','Start with two signals and four blanks. Reshuffle when empty. After each signal, retire one blank or draw again for free.','The deck always retains at least one blank.','Render six cards, a discard pile and the probability of the next signal.'],
  ['Portal',400,'Linked exits','Link gates','A barrier separates the two sides.','A linked pair redirects travel around it.','Keep the entrance and exit visible together while teaching spatial shortcuts.',
    on=>rect(149,12,22,136,ink)+rect(105,42,14,76,blue)+rect(203,42,14,76,red)+dot(on?262:55,80,15,gold)+path(on?'M221 80h18l-7 -7m7 7-7 7':'M75 80h18l-7 -7m7 7-7 7',ink),
    'Relay vault','Route a rolling charge past two barriers into a socket.','A pair of linked ramps transfers the charge and preserves speed. Rotate the exit to aim.','You have one ramp pair and three launches.','Use a moving circle. Transfer it at a gate, then draw its new velocity vector.'],
  ['SUPERHOT',322500,'Movement as time','Take a step','Stay still to slow incoming hazards.','A step advances both the player and the hazards.','Tie the simulation clock to a deliberate action so hesitation becomes planning time.',
    on=>repeat(7,i=>rect(22+i*40,25,2,110,'#c2cde1'))+dot(91,on?51:98,16,blue)+repeat(3,i=>rect((on?122:215)+i*21,94,15,8,red))+label(236,47,on?'STEP':'PAUSE'),
    'Clockwork courier','Reach the opposite edge of a room full of sliding doors.','Every move advances all doors one phase. Waiting advances nothing.','A closing door sends you to the start. Show the next phase in advance.','Use three door states and one movement key. Advance both on the same input.'],
  ['Vampire Survivors',1794680,'Automatic attacks','Move into range','The target is beyond the pulse radius.','Positioning brings it inside an automatic attack.','Automate firing to make spacing the primary decision.',
    on=>dot(on?180:90,80,66,'#aecaff')+dot(on?180:90,80,18,blue)+dot(230,80,12,on?gold:red)+(on?path('M200 80H220',white,6):'')+dot(265,45,10,red),
    'Pollinator','Pollinate eight flowers before the sun sets in 45 seconds.','A pulse fires every two seconds and affects all flowers within two tiles.','Each flower scores once. There is no manual pulse button.','Add a radius ring, a countdown and three flowers that change color when hit.'],
  ['Celeste',504230,'Limited air dash','Spend dash','One charge is available in midair.','A burst crosses the gap and spends the charge.','Communicate ability state through color and restore it on landing.',
    on=>rect(0,108,108,52,ink)+rect(212,85,108,75,ink)+(on?path('M85 70L217 43','#80abff',10):'')+dot(on?225:85,on?41:70,15,on?red:blue)+label(152,28,on?'0 charges':'1 charge')
    ,'Skyline skip','Cross three gaps and reach a beacon.','A tap launches a short burst in the chosen direction. Landing restores one charge.','The first gap teaches the burst. The second requires aiming up. The third has a low ceiling.','Build two platforms and one dash. Tint the player when the charge is spent.']
]
const grid=document.querySelector('#studies')
function diagram(study,on){
  return `<svg viewBox="0 0 320 160" role="img" aria-label="${study[on?5:4]}">${study[7](on)}</svg>`
}
if(grid){
  for(const study of studies.slice(0,grid.classList.contains('full')?12:3)){
    const [name,id,mechanic,action,before,after,lesson]=study
    const card=document.createElement('article')
    card.id='study-'+id
    card.innerHTML=`<div class="diagram">${diagram(study,false)}</div><div class="explain"><a href="https://store.steampowered.com/app/${id}/">${name} ↗</a><h3>${mechanic}</h3><p aria-live="polite">${before}</p><button class="btn">${action}</button><p>${lesson}</p><a href="ideas.html?game=${id}">Try a challenge →</a></div>`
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
  const twists={
    2198150:['Start with a garden behind two banks.','Lock the first canal stroke and ask the player to route around it.'],
    1291340:['Place a blocked roof in the middle of the board.','Require the relay to sit on a marked roof.'],
    287980:['Move the shortcut after the third departure.','Put both of the first two letters on the same island.'],
    1455840:['Lock a central wire tile in place.','Make one corner tile turn clockwise only.'],
    736260:['Add a second dock that opens only when the crane moves.','Start with the MOVE token on the other machine.'],
    590380:['Mark one cell that clouds cannot enter.','Give the player one diagonal push per level.'],
    2379780:['Replace the three modules with +1, ×4 and +4. Keep the target at 20.','Replace the modules with +3, ×3 and +2. Keep the target at 20.'],
    646570:['Reveal the top card before each retirement decision.','Once per run, let the player put a blank at the bottom.'],
    400:['Add one surface that bounces the charge.','Lock the exit angle after the first launch.'],
    322500:['Offset the last door by one phase.','Offer one backwards step that also rewinds the doors.'],
    1794680:['Move one flower along a predictable loop.','Put two flowers on opposite sides of a narrow wall.'],
    504230:['Move the final platform slowly up and down.','Add a collectible above the second gap for a riskier route.']
  }
  const styles=['cut paper','chunky pixels','ink sketches','clay miniatures','neon outlines','wooden toys']
  const limits=['Use only three colors and a distinct shape for each state.','Teach the first move without text.','Show feedback through movement and symbols alone.','Fit the entire level on a single portrait screen.','Use a single sound cue to mark progress and pair it with a visual cue.']
  const query=new URLSearchParams(location.search)
  generator.innerHTML=`<div class="filters"><select aria-label="Choose a mechanic"><option value="">Random mechanic</option>${studies.map(s=>`<option value="${s[1]}">${s[2]} · ${s[0]}</option>`).join('')}</select><button class="btn primary">Generate challenge ↻</button></div><article></article>`
  const select=generator.querySelector('select'),brief=generator.querySelector('article')
  const find=id=>studies.find(s=>String(s[1])===id)
  const pick=arr=>Math.floor(Math.random()*arr.length)
  let last
  function generate(initial=false){
    const specified=initial&&find(query.get('game'))
    if(specified)select.value=specified[1]
    const pool=studies.filter(s=>s!==last?.study)
    const study=find(select.value)||pool[pick(pool)]
    const [name,id,mechanic,,,,,,title,goal,rule,constraint,start]=study
    let style=specified&&styles[query.get('style')]||styles[pick(styles)]
    let limit=specified&&limits[query.get('limit')]||limits[pick(limits)]
    if(last?.study===study&&limit===last.limit)limit=limits[(limits.indexOf(limit)+1)%limits.length]
    const twist=specified&&query.get('twist')==='1'?1:specified?0:last?.study===study?1-last.twist:pick(twists[id])
    const extra=twists[id][twist]
    last={study,limit,twist}
    const url=new URL(location.href)
    url.search=new URLSearchParams({game:id,twist,style:styles.indexOf(style),limit:limits.indexOf(limit)})
    history.replaceState(null,'',url)
    brief.innerHTML=`<div class="diagram">${diagram(study,true)}</div><div class="explain"><a href="mechanics.html#study-${id}">${mechanic} · ${name} ↗</a><h2>${title}</h2><p>${goal}</p><h3>Core rules</h3><p>${rule} ${constraint}</p><h3>Second round</h3><p>${extra}</p><h3>Creative constraint</h3><p>Build the scene with ${style}. ${limit}</p><h3>First prototype</h3><p>${start}</p><button class="btn">Copy brief</button> <button class="btn">Copy link</button><small role="status"></small></div>`
    brief.querySelectorAll('button').forEach((btn,i)=>btn.onclick=async()=>{
      const text=i?url.href:[title,mechanic,goal,rule,constraint,extra,style,limit,start,url.href].join('\n')
      try{await navigator.clipboard.writeText(text);brief.querySelector('small').textContent='Copied'}
      catch{window.prompt('Copy this text',text)}
    })
  }
  generate(true)
  select.onchange=generator.querySelector('button').onclick=()=>generate()
}
