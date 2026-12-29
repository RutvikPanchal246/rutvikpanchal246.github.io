import {signedIn,requestLogin,privateFile} from './auth.js'
import {mediaLinks} from './media.js'
const $=s=>document.querySelector(s)
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const read=path=>fetch('assets/'+path+'.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()})
if(location.pathname.endsWith('/')||location.pathname.endsWith('/index.html')){
  if(['#contact','#about'].includes(location.hash))location.replace('studio.html'+location.hash)
}
if($('#studies')||$('#challenge'))import('./mechanics.js')

const menu=$('.menu'),nav=$('#navigation')
function setMenu(open){
  menu.setAttribute('aria-expanded',String(open))
  nav.classList.toggle('open',open)
}
menu.onclick=()=>{
  const open=!nav.classList.contains('open')
  setMenu(open)
  if(open)nav.querySelector('.mobile-home').focus({preventScroll:true})
}
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&nav.classList.contains('open')){
    setMenu(false)
    menu.focus()
  }
})
document.addEventListener('click',event=>{
  if(!menu.contains(event.target))setMenu(false)
})
document.addEventListener('focusin',event=>{
  if(!event.target.closest('header'))setMenu(false)
})
matchMedia('(max-width:1000px)').addEventListener('change',()=>setMenu(false))

const kits=$('.kits')
if(kits){
  const prev=$('.prev'),next=$('.next')
  const step=()=>kits.querySelector('li').offsetWidth+parseFloat(getComputedStyle(kits).columnGap)
  const slides=[...kits.querySelectorAll('li')]
  let active
  function centerCard(){
    const index=Math.round(kits.scrollLeft/step())
    if(active===slides[index])return
    active?.classList.remove('centered')
    active=slides[index]
    active?.classList.add('centered')
  }
  function edges(){
    if(kits.classList.contains('fan')&&matchMedia('(max-width:850px)').matches)centerCard()
    prev.disabled=kits.scrollLeft<4
    next.disabled=kits.scrollLeft+kits.clientWidth>=kits.scrollWidth-4
    prev.hidden=next.hidden=kits.scrollWidth<=kits.clientWidth+4
  }
  prev.onclick=()=>kits.scrollBy({left:-step()})
  next.onclick=()=>kits.scrollBy({left:step()})
  kits.addEventListener('scroll',edges,{passive:true})
  addEventListener('resize',edges)
  if(kits.classList.contains('fan')&&matchMedia('(max-width:850px)').matches){
    kits.scrollTo({left:(kits.scrollWidth-kits.clientWidth)/2,behavior:'instant'})
  }
  edges()
  for(const button of kits.querySelectorAll('[data-preview]')){
    const preview=document.getElementById(button.dataset.preview)
    button.onclick=()=>preview.showModal()
    const project=new URLSearchParams(location.search).get('project')
    if(project&&button.dataset.preview==='project-'+project)preview.showModal()
    preview.onclose=()=>preview.querySelector('video')?.pause()
    preview.onclick=event=>{
      if(event.target!==preview)return
      const {left,right,top,bottom}=preview.getBoundingClientRect()
      if(event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom)preview.close()
    }
  }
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
    $('.spec .summary').textContent=model.description||''
    $('.spec .extras').replaceChildren()
    mediaLinks($('.spec .extras'),model)
    $('.spec p').textContent=model.category+' · '+model.triangles.toLocaleString()+' triangles'
    const [glb,zip]=dialog.querySelectorAll('a')
    for(const [link,ext] of [[glb,'glb'],[zip,'zip']]){
      link.dataset.asset='models/'+id+'.'+ext
      link.href='login.html?asset='+link.dataset.asset
    }
    motion.hidden=true
    wire.disabled=true
    setWire(false)
    zip.textContent='Download source ZIP'
    zip.hidden=!model.zip

    const canvas=document.createElement('canvas')
    canvas.setAttribute('aria-label',model.name+' interactive 3D preview')
    $('.stage canvas').replaceWith(canvas)
    const status=$('.stage span')
    status.textContent='Loading 3D…'
    dialog.showModal()
    try{
      if(!await signedIn())throw Error('guest')
      const {show}=await import('./viewer.js')
      const source=URL.createObjectURL(await privateFile(glb.dataset.asset))
      let next
      try{
        if(token!==session)return
        next=await show(canvas,id,source)
      }finally{URL.revokeObjectURL(source)}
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
    }catch(error){
      if(token===session){
        canvas.style.background='center / contain no-repeat url("assets/models/'+id+'.webp")'
        status.textContent=error.message==='guest'?'Sign in for interactive 3D':'Static preview · 3D unavailable'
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
  let platform='android',selected='',page=0,pageSize=10
  const rankAt=(rows,i)=>rows[i][4]??(i+1)
  if(!days.length){chart.textContent='No snapshots collected in the last seven days.';return}
  chart.innerHTML='<div class="filters"><div class="tabs">'+Object.entries(platforms).map(([id,[label]])=>'<button data-tab="'+id+'">'+label+'</button>').join('')+'</div><select aria-label="Chart date"></select></div><div class="results" aria-live="polite"></div>'
  const select=chart.querySelector('select')
  const date=d=>new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
  function update(scroll=false){
    const available=days.filter(d=>data[d][platform])
    const results=chart.querySelector('.results')
    chart.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===platform))
    select.innerHTML=available.map(d=>'<option value="'+d+'">'+date(d)+' UTC</option>').join('')+'<option value="week">Last 7 days</option>'
    if(!available.length){results.textContent='No recent snapshots for this platform.';return}
    if(selected==='week'||available.includes(selected))select.value=selected
    const day=select.value,week=day==='week'
    const past=week?null:data[new Date(Date.parse(day)-86400000).toISOString().slice(0,10)]?.[platform]
    const totals=new Map()
    for(const d of week?available:[day]){
      data[d][platform].forEach((row,i)=>{
        const id=row[1], entry=totals.get(id)||{row,points:0,best:100,count:0,latest:d}
        const rank=rankAt(data[d][platform],i)
        entry.points+=101-rank
        entry.count++
        entry.best=Math.min(entry.best,rank)
        totals.set(id,entry)
      })
    }
    const ranked=[...totals.values()].sort((a,b)=>b.points-a.points||a.best-b.best||b.latest.localeCompare(a.latest)).slice(0,100)
    const start=page*pageSize
    const note=week?available.length+' of 7 days collected · '+totals.size+' unique titles':past?'Change since '+date(new Date(Date.parse(day)-86400000)):'No prior-day comparison'
    const history=url=>{
      if(!full)return ''
      const labels=[],bars=[]
      for(let i=6;i>=0;i--){
        const d=new Date(Date.now()-i*86400000).toISOString().slice(0,10)
        const ranks=data[d]?.[platform]
        const index=ranks?.findIndex(r=>r[1]===url)
        const rank=index>=0?rankAt(ranks,index):0
        labels.push(date(d)+': '+(!ranks?'no data':rank?'#'+rank:'absent'))
        bars.push('<i style="height:'+(rank?4+(101-rank)*.27:3)+'px" class="'+(rank?'ranked':'')+'"></i>')
      }
      return '<span class="history" aria-label="'+labels.join(', ')+'" title="'+labels.join(', ')+'">'+bars.join('')+'</span>'
    }
    results.innerHTML='<p>'+platforms[platform][1]+' · '+note+(full?'<small>Seven-day history runs left to right. Taller bars indicate higher ranks.</small>':'')+'</p><ol>'+ranked.slice(start,start+(full?pageSize:5)).map(({row:[name,url,img,detail],points,count,best},i)=>{
      const rank=week?start+i+1:rankAt(data[day][platform],start+i)
      const old=past?.findIndex(r=>r[1]===url),diff=old>=0?rankAt(past,old)-rank:0
      const delta=!past?'':old<0?'New':diff>0?'↑ '+diff:diff<0?'↓ '+(-diff):'–'
      if(![url,img].every(v=>v.startsWith('https://')))return ''
      return '<li><a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer"><b>' +rank+'</b><img loading="lazy" referrerpolicy="no-referrer" alt="" src="'+escape(img)+'"><strong>'+escape(name)+'<small>'+escape(week?count+(count===1?' day':' days')+' · Best #'+best:detail||platforms[platform][0])+'</small></strong>'+history(url)+'<span>'+(week?points+' pts':delta)+'</span>↗</a></li>'
    }).join('')+'</ol>'
    if(full){
      const pager=document.createElement('div')
      pager.className='pager'
      const pages=Math.ceil(ranked.length/pageSize)
      pager.innerHTML=`<label>Rows <select aria-label="Games per page"><option>10</option><option>20</option></select></label>
        <span>${start+1}–${Math.min(start+pageSize,ranked.length)} of ${ranked.length}</span>
        <button aria-label="Previous page" ${page===0?'disabled':''}>←</button>
        <span>Page ${page+1} of ${pages}</span>
        <button aria-label="Next page" ${page+1>=pages?'disabled':''}>→</button>`
      const size=pager.querySelector('select')
      size.value=pageSize
      size.onchange=()=>{
        pageSize=Number(size.value)
        page=Math.floor(start/pageSize)
        update(true)
      }
      const [prev,next]=pager.querySelectorAll('button')
      prev.onclick=()=>{page--;update(true)}
      next.onclick=()=>{page++;update(true)}
      results.append(pager)
      if(scroll){
        results.tabIndex=-1
        results.focus({preventScroll:true})
        chart.scrollIntoView({block:'start'})
      }
      const button=document.createElement('button')
      button.className='btn export'
      button.textContent='Download chart CSV'
      button.onclick=async()=>{
        if(!await signedIn())return requestLogin()
        const rows=[['Date (UTC)','Platform','Rank','Title','Listing URL']]
        for(const d of week?available:[day]){
          data[d][platform].forEach(([name,url],i)=>rows.push([d,platform,rankAt(data[d][platform],i),name,url]))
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
  chart.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{platform=b.dataset.tab;page=0;update()})
  select.onchange=()=>{selected=select.value;page=0;update()}
  update()
}
