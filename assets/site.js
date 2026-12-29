const $=s=>document.querySelector(s)
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const read=path=>fetch('assets/'+path+'.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()})
if(location.pathname.endsWith('/')||location.pathname.endsWith('/index.html')){
  if(['#apps','#games','#contact','#about'].includes(location.hash))location.replace('studio.html'+location.hash)
}
if($('#studies')||$('#challenge'))import('./mechanics.js')

const reveals=document.querySelectorAll('.reveal')
if(reveals.length){
  const seen=new IntersectionObserver(entries=>entries.forEach(e=>{
    if(e.isIntersecting){e.target.classList.add('in');seen.unobserve(e.target)}
  }),{threshold:.12})
  reveals.forEach(el=>seen.observe(el))
}
const kits=$('.kits')
if(kits){
  const prev=$('.arrows .prev'),next=$('.arrows .next')
  const step=()=>kits.querySelector('.kit').offsetWidth+parseFloat(getComputedStyle(kits.querySelector('.kit')).marginRight)
  function edges(){
    prev.disabled=kits.scrollLeft<4
    next.disabled=kits.scrollLeft+kits.clientWidth>=kits.scrollWidth-4
  }
  prev.onclick=()=>kits.scrollBy({left:-step()})
  next.onclick=()=>kits.scrollBy({left:step()})
  kits.addEventListener('scroll',edges,{passive:true})
  addEventListener('resize',edges)
  edges()
}

const dialog=$('#viewer')
if(dialog){
  const catalog=read('models/catalog')
  const search=$('#library input'),category=$('#library select')
  async function filter(){
    const items=await catalog
    let count=0
    for(const el of document.querySelectorAll('.prop')){
      const item=items.find(m=>m.id===el.querySelector('button').dataset.model)
      el.hidden=(category.value && item.category!==category.value)||![item.name,item.category,...item.tags||[]].join(' ').toLowerCase().includes(search.value.trim().toLowerCase())
      if(!el.hidden)count++
    }
    $('#empty').hidden=!!count
  }
  if(search){
    const requested=new URLSearchParams(location.search).get('category')
    if([...category.options].some(o=>o.value===requested))category.value=requested
    search.oninput=category.onchange=filter
    filter()
  }
  const motion=$('#motion'),clip=$('#motion select'),toggle=$('#motion button')
  function setPlaying(active){
    viewer.play(active)
    toggle.textContent=active?'Pause':'Play'
  }
  toggle.onclick=()=>setPlaying(toggle.textContent==='Play')
  clip.onchange=()=>{viewer.select(clip.value);setPlaying(true)}
  const wire=$('#wire')
  function setWire(on){
    wire.setAttribute('aria-pressed',String(on))
    viewer?.wire(on)
  }
  wire.onclick=()=>setWire(wire.getAttribute('aria-pressed')!=='true')
  let viewer,session=0
  $('.close').onclick=()=>dialog.close()
  dialog.onclose=()=>{session++;viewer?.dispose();viewer=null}
  $('.reset').onclick=()=>viewer?.reset()
  document.querySelectorAll('[data-model]').forEach(button=>button.onclick=async()=>{
    const id=button.dataset.model,token=++session
    const model=(await catalog).find(m=>m.id===id)
    $('.spec h2').textContent=model.name
    $('.spec p').textContent=model.category+' · '+model.triangles.toLocaleString()+' triangles'
    const [glb,zip]=dialog.querySelectorAll('a')
    glb.href='assets/models/'+id+'.glb'
    motion.hidden=true
    wire.disabled=true
    setWire(false)
    zip.textContent=model.animations?'Original Blender + GLB ZIP':'Original pack ZIP'
    zip.hidden=!model.zip
    zip.href='assets/models/'+id+'.zip'
    const canvas=document.createElement('canvas')
    canvas.setAttribute('aria-label',model.name+' interactive 3D preview')
    $('.stage canvas').replaceWith(canvas)
    const status=$('.stage span')
    status.textContent='Loading 3D…'
    dialog.showModal()
    try{
      const {show}=await import('./viewer.js')
      if(token!==session)return
      const next=await show(canvas,id)
      if(token!==session)return next.dispose()
      viewer=next
      wire.disabled=false
      status.textContent=''
      if(viewer.clips.length){
        const names=[...new Set([...(model.animations||[]),...viewer.clips])].filter(n=>viewer.clips.includes(n))
        clip.replaceChildren(...names.map(n=>new Option(n,n)))
        motion.hidden=false
        viewer.select(clip.value)
        setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      }
    }catch{
      if(token===session){
        canvas.style.background='center / contain no-repeat url("assets/models/'+id+'.webp")'
        status.textContent='Static preview · 3D unavailable'
      }
    }
  })
  const requested=new URLSearchParams(location.search).get('model')
  if(requested)Array.from(document.querySelectorAll('[data-model]')).find(el=>el.dataset.model===requested)?.click()
}

const chart=$('#chart')
if(chart)read('trends').then(charts).catch(()=>chart.textContent='Charts unavailable. Please try again later.')
function charts(data){
  const platforms={android:['Android','US · Google Play free games'],ios:['iOS','US · App Store free games'],steam:['Steam','Global · Most played'],web:['Web','itch.io · Popular browser games']}
  const days=Object.keys(data).sort().reverse().filter(day=>Date.parse(day)<=Date.now() && Date.now()-Date.parse(day)<7*86400000)
  const full=chart.classList.contains('full')
  let platform='android',selected=''
  if(!days.length){chart.textContent='No snapshots collected in the last seven days.';return}
  chart.innerHTML='<div class="filters"><div class="tabs">'+Object.entries(platforms).map(([id,[label]])=>'<button data-tab="'+id+'">'+label+'</button>').join('')+'</div><select aria-label="Chart date"></select></div><div class="results" aria-live="polite"></div>'
  const select=chart.querySelector('select')
  const date=d=>new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
  function update(){
    const available=days.filter(d=>data[d][platform])
    const results=$('.results')
    chart.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===platform))
    select.innerHTML=available.map(d=>'<option value="'+d+'">'+date(d)+' UTC</option>').join('')+'<option value="week">Last 7 days</option>'
    if(!available.length){results.textContent='No recent snapshots for this platform.';return}
    if(selected==='week'||available.includes(selected))select.value=selected
    const day=select.value,week=day==='week'
    const past=week?null:data[new Date(Date.parse(day)-86400000).toISOString().slice(0,10)]?.[platform]
    const totals=new Map()
    for(const d of week?available:[day]){
      data[d][platform].forEach((row,i)=>{
        const id=row[1], entry=totals.get(id)||{row,points:0,best:10,count:0,latest:d}
        entry.points+=10-i;entry.count++;entry.best=Math.min(entry.best,i+1)
        totals.set(id,entry)
      })
    }
    const ranked=[...totals.values()].sort((a,b)=>b.points-a.points||a.best-b.best||b.latest.localeCompare(a.latest))
    const note=week?available.length+' of 7 days collected · '+ranked.length+' unique titles':past?'Change since '+date(new Date(Date.parse(day)-86400000)):'No prior-day comparison'
    const history=url=>{
      if(!full)return ''
      const labels=[],bars=[]
      for(let i=6;i>=0;i--){
        const d=new Date(Date.now()-i*86400000).toISOString().slice(0,10)
        const ranks=data[d]?.[platform]
        const rank=ranks?ranks.findIndex(r=>r[1]===url)+1:0
        labels.push(date(d)+': '+(!ranks?'no data':rank?'#'+rank:'outside top 10'))
        bars.push('<i style="height:'+(rank?4+(11-rank)*2.7:3)+'px" class="'+(rank?'ranked':'')+'"></i>')
      }
      return '<span class="history" aria-label="'+labels.join(', ')+'" title="'+labels.join(', ')+'">'+bars.join('')+'</span>'
    }
    results.innerHTML='<p>'+platforms[platform][1]+' · '+note+(full?'<small>Seven-day rank history runs left to right. Taller bars indicate higher ranks. Hover for daily positions.</small>':'')+'</p><ol>'+ranked.slice(0,full?ranked.length:5).map(({row:[name,url,img,detail],points,count,best},i)=>{
      const old=past?.findIndex(r=>r[1]===url),diff=old-i
      const delta=!past?'':old<0?'New':diff>0?'↑ '+diff:diff<0?'↓ '+(-diff):'–'
      if(![url,img].every(v=>v.startsWith('https://')))return ''
      return '<li><a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer"><b>'+(i+1)+'</b><img loading="lazy" referrerpolicy="no-referrer" alt="" src="'+escape(img)+'"><strong>'+escape(name)+'<small>'+escape(week?count+(count===1?' day':' days')+' · Best #'+best:detail||platforms[platform][0])+'</small></strong>'+history(url)+'<span>'+(week?points+' pts':delta)+'</span>↗</a></li>'
    }).join('')+'</ol>'
    if(full){
      const button=document.createElement('button')
      button.className='btn export'
      button.textContent='Download chart CSV'
      button.onclick=()=>{
        const rows=[['Date (UTC)','Platform','Rank','Title','Listing URL']]
        for(const d of week?available:[day]){
          data[d][platform].forEach(([name,url],i)=>rows.push([d,platform,i+1,name,url]))
        }
        function field(value){
          const text=String(value).replaceAll('"','""')
          const safe=/^\s*[=+@-]/.test(text)?"'"+text:text
          return '"'+safe+'"'
        }
        const csv=rows.map(row=>row.map(field).join(',')).join('\r\n')
        const link=document.createElement('a')
        link.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}))
        link.download=platform+'-'+day+'.csv'
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),1000)
      }
      results.append(button)
    }
    results.querySelectorAll('img').forEach(img=>img.onerror=()=>{img.onerror=null;img.src='assets/icon.png'})
  }
  chart.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{platform=b.dataset.tab;update()})
  select.onchange=()=>{selected=select.value;update()}
  update()
}
