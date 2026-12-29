const $=s=>document.querySelector(s)
const budget=$('#budget'),slider=$('#density'),round=$('#rounding'),surface=$('#surface')
const label=$('#actual'),lod=$('#lod'),compare=$('#compare'),wire=$('#wire'),save=$('.spec a')
const presets=[...document.querySelectorAll('.ratios button')]
const url=(data,type)=>URL.createObjectURL(new Blob([data],{type}))
function pressed(button,on){button.setAttribute('aria-pressed',String(on))}

export function setup(viewer,model,settings={}){
  const {id,triangles:total}=model
  const worker=new Worker(new URL('./mesh-worker.js',import.meta.url),{type:'module'})
  worker.postMessage({source:viewer.source})
  let seq=0,timer,customURL,actual=total,before=false,lines=false
  const min=Math.ceil(total*.1),max=total*4
  for(const el of [budget,slider]){el.min=min;el.max=max}
  round.value=settings.smooth??80
  $('#tuning').disabled=false
  wire.disabled=false
  pressed(wire,false)
  function info(){
    label.textContent=(before?'Original · ':'Preview · ')+(before?total:actual).toLocaleString()+' triangles'
  }
  function original(on){
    before=on
    viewer.compare(on)
    compare.textContent=on?'Show edited':'Show original'
    pressed(compare,on)
    info()
  }
  compare.onclick=()=>original(!before)
  wire.onclick=()=>{lines=!lines;pressed(wire,lines);viewer.wire(lines)}
  function enable(on){
    save.toggleAttribute('inert',!on)
    lod.disabled=!on
    compare.disabled=!on||+budget.value===total
  }
  function resetFile(){
    if(customURL)URL.revokeObjectURL(customURL)
    customURL=null
    save.href='assets/models/'+id+'.glb'
    save.download=id+'.glb'
    save.textContent='Download GLB'
  }
  function fail(message){
    label.textContent=message
    lod.textContent='Download LOD pack'
    $('#tuning').disabled=false
  }
  worker.onerror=()=>{update(total);lod.disabled=true;fail('Optimizer unavailable. Original GLB ready.')}
  worker.onmessage=async({data:{seq:job,pack,bytes,triangles,levels,error}})=>{
    if(job!==seq)return
    if(pack){
      $('#tuning').disabled=false
      enable(true)
      if(error)return fail(error)
      const a=document.createElement('a')
      a.href=url(bytes,'application/zip')
      a.download=id+'-lods.zip'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
      lod.textContent='Download LOD pack'
      label.textContent='LOD triangles · '+levels.map(l=>l.triangles).join(' / ')
      return
    }
    if(error)return fail(error)
    try{
      await viewer.preview(bytes,()=>job===seq)
      if(job!==seq)return
      actual=triangles
      customURL=url(bytes,'model/gltf-binary')
      save.href=customURL
      save.download=id+'-'+actual+'.glb'
      save.textContent='Download edited GLB'
      info();enable(true)
    }catch(e){if(job===seq)fail(e.message)}
  }
  function request(pack){
    worker.postMessage({seq,target:+budget.value,smooth:+round.value/100,id,pack})
  }
  function update(n){
    clearTimeout(timer);seq++
    resetFile()
    enable(false)
    if(before)original(false)
    if(!Number.isInteger(n)||n<min||n>max){
      label.textContent='Enter '+min+' to '+max+' triangles.'
      return
    }
    budget.value=slider.value=n
    surface.hidden=n<=total
    $('#surface output').textContent=round.value+'%'
    for(const b of presets)pressed(b,n===Math.round(total*+b.dataset.ratio))
    if(n===total){
      actual=total
      viewer.compare(true)
      info();enable(true)
    }else{
      label.textContent='Updating geometry…'
      timer=setTimeout(()=>request(false),130)
    }
  }
  for(const el of [budget,slider])el.oninput=()=>update(el.valueAsNumber)
  round.oninput=()=>update(+budget.value)
  for(const b of presets)b.onclick=()=>update(Math.round(total*+b.dataset.ratio))
  lod.onclick=()=>{
    if(before)original(false)
    enable(false)
    $('#tuning').disabled=true
    lod.textContent='Building levels…'
    request(true)
  }
  update(settings.target??total)
  return ()=>{
    clearTimeout(timer);seq++;worker.terminate()
    resetFile()
    enable(false)
    save.removeAttribute('inert')
    lod.textContent='Download LOD pack'
    $('#tuning').disabled=true
    wire.disabled=true
    label.textContent=''
    surface.hidden=true
    compare.textContent='Show original'
    pressed(compare,false)
    for(const b of [...presets,compare,wire,lod])b.onclick=null
    budget.oninput=slider.oninput=round.oninput=null
  }
}
