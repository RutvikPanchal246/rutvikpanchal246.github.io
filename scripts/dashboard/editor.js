const $=s=>document.querySelector(s)
const modal=$('dialog'),form=$('form'),fields=$('#fields'),notice=$('[role=alert]')
const labels={templates:'template',models:'model',mechanics:'mechanic'}
const intros={
  templates:'Share Unity source projects, gameplay videos and playable Web builds.',
  models:'Manage downloadable GLBs, previews, tags and optional source packs.',
  mechanics:'Edit interactive lessons and the challenges in the idea generator.'
}
let state=await fetch('/catalog').then(r=>r.json())
$('header img').src=state.preview+'/assets/logo.webp'
let kind='templates',current,busy=false
const text=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
function render(){
  const rows=state.content[kind]
  const list=$('#list')
  const search=$('#search').value.trim().toLowerCase()
  $('h1').textContent=document.querySelector('[data-kind="'+kind+'"]').textContent
  $('#intro').textContent=intros[kind]
  $('#add').textContent='+ New '+labels[kind]
  $('#preview').href=state.preview+'/'+kind+'.html'
  $('#sync').disabled=!state.storage
  $('#connection').textContent=state.storage?'Storage key available locally.':'Private storage offline. Configure Supabase to enable syncing.'
  for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',b.dataset.kind===kind)
  list.replaceChildren()
  for(const item of rows){
    const info=kind==='models'?item.category+' · '+item.triangles.toLocaleString()+' triangles':
      kind==='templates'?[item.engine,...item.platforms||[]].join(' · '):item.game+' · '+item.action
    if(!(item.name+' '+info+' '+item.id).toLowerCase().includes(search))continue
    const row=document.createElement('div')
    row.className='row'
    const image=kind==='models'?'assets/models/'+item.id+'.webp':item.icon
    const dest=kind==='models'?'models.html?model='+item.id:kind==='templates'?'templates.html?project='+item.id:'mechanics.html?study='+item.id
    row.innerHTML=(image?'<img alt="" src="'+text(state.preview+'/'+image)+'">':'<span class="badge">'+text(item.name[0])+'</span>')+
      '<div><strong>'+text(item.name)+'</strong><p>'+text(info)+'</p></div><a target="_blank" rel="noopener" href="'+text(state.preview+'/'+dest)+'">View ↗</a><button>Edit</button>'
    row.querySelector('button').onclick=()=>edit(item)
    list.append(row)
  }
  if(!list.children.length)list.innerHTML=rows.length?'<p class="empty">No matching items.</p>':
    '<div class="empty"><h2>No projects yet</h2><p>Add a project to replace the concept cards on the homepage and template page.</p></div>'
}
function edit(item={}){
  current=item
  const existing=!!item.id
  const pack=state.pack.includes(item.id)
  notice.textContent=''
  $('#title').textContent=(existing?'Edit ':'New ')+labels[kind]
  $('#remove').hidden=!existing||state.pinned[kind].includes(item.id)
  const field=(key,label,options='',value=item[key])=>{
    const req=options.includes('optional')?'':'required'
    const control=options.includes('area')?`<textarea name="${key}" ${req}>${text(value)}</textarea>`:
      `<input name="${key}" value="${text(value)}" ${req} ${key==='id'?'pattern="[a-z][a-z0-9\\-]{0,63}" maxlength="64"':''} ${existing&&key==='id'?'readonly':''}>`
    return `<label class="${options.includes('wide')||options.includes('area')?'wide':''}">${label}${control}</label>`
  }
  const upload=(key,label,accept,hint,required=false)=>`<label class="wide">${label}<input type="file" name="${key}" accept="${accept}" ${required?'required':''}><small>${text(hint)}</small></label>`
  const check=(key,label)=>`<label class="check wide"><input type="checkbox" name="${key}">${label}</label>`
  let html=field('name','Name')+field('id','Permanent ID')+'<small class="wide">Use a lowercase ID like forest-runner. When editing, leave file fields empty to keep existing files.</small>'
  if(kind==='templates'){
    html+=field('unity','Unity version, e.g. 6000.0.32f1','wide',item.engine?.replace(/^Unity /,''))+
      '<strong class="wide">Supported platforms</strong><div class="choices">'+state.platforms.map(p=>`<label class="check"><input type="checkbox" name="platforms" value="${p}" ${item.platforms?.includes(p)?'checked':''}>${p}</label>`).join('')+'</div>'+
      field('description','Project description and setup notes','area')+
      upload('source','Unity source ZIP','.zip','Include Assets, Packages, ProjectSettings, README and license. Omit Library, credentials and build output. Up to 300 MiB.',!existing)
  }
  if(kind==='models'){
    html+=field('category','Category')+field('tags','Search tags, comma separated','optional',item.tags?.join(', '))+
      field('description','Description and license notes','area optional')
    if(pack)html+='<p class="wide">Animal files are maintained together in the woodland pack. You can edit metadata and previews here.</p>'
    else html+=upload('glb','3D model','.glb','Self-contained GLB up to 64 MB. Triangle and animation data are detected automatically.',!existing)+
      upload('source','Optional source ZIP','.zip','Include a matching GLB named after the ID at the ZIP root.')+(item.zip?check('clearSource','Remove the current ZIP'):'')
  }
  if(kind!=='mechanics')html+=upload('cover','Cover image','image/png,image/webp,image/jpeg','PNG, JPEG or WebP. Converted to WebP when saved.',kind==='models'&&!existing)
  else{
    html+=field('game','Reference game')+field('steam','Steam app ID (optional)','optional')+
      '<label>Interactive diagram<select name="diagram">'+Object.entries(state.diagrams).map(([id,name])=>`<option value="${id}" ${id===item.diagram?'selected':''}>${name}</option>`).join('')+'</select></label>'+
      field('action','Action button label')+field('before','Before the action')+field('after','After the action')+field('lesson','Design lesson','area')+
      '<h3>Idea generator</h3>'+field('title','Challenge title')+field('goal','Goal')+field('rule','Core rule','area')+field('constraint','Constraint','area')+field('start','First prototype','area')+field('first','Second round A')+field('second','Second round B')
  }
  html+='<h3>Public previews</h3>'+upload('video','Gameplay video','video/mp4,video/webm','Optional MP4 or WebM, up to 100 MiB.')+
    (item.video?check('clearVideo','Remove existing video'):'')+
    field('url','Hosted game URL (optional HTTPS)','optional wide',item.play?.startsWith('https://')?item.play:'')+
    upload('web','Or upload WebGL build ZIP','.zip','Include index.html and its build files. Use Unity Decompression Fallback or disable compression. Up to 300 MiB.')+
    check('trusted','I trust this browser build to run on the public website.')+
    (item.play?check('clearPlay','Remove existing browser build or link'):'')+
    '<h3>Placement</h3>'+check('firstItem','Move to the beginning of the collection')
  fields.innerHTML=html
  const id=form.elements.id
  if(existing)id.removeAttribute('pattern')
  else{
    let custom=false
    id.oninput=()=>{custom=!!id.value}
    form.elements.namedItem('name').oninput=event=>{
      if(!custom)id.value=event.target.value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^[^a-z]+|-$|^-+/g,'').slice(0,64)
    }
  }
  modal.showModal()
  modal.scrollTop=0
}
async function webp(file){
  const image=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  const ratio=Math.min(1,1024/Math.max(image.width,image.height))
  canvas.width=Math.max(1,Math.round(image.width*ratio))
  canvas.height=Math.max(1,Math.round(image.height*ratio))
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
  image.close()
  return new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.93))
}
async function submit(action){
  if(busy)return
  const record=new FormData(form)
  busy=true
  notice.textContent='Validating and rebuilding…'
  for(const node of form.elements)node.disabled=true
  try{
    const values={platforms:record.getAll('platforms')},files={},parts=[]
    if(action!=='remove')for(const [key,value] of record){
      if(value instanceof File){
        if(!value.size)continue
        const blob=key==='cover'?await webp(value):value
        files[key]=blob.size
        parts.push(blob)
      }else if(key!=='platforms')values[key]=value
    }
    if(values.clearPlay)values.url=''
    const meta={version:state.version,kind,action,id:record.get('id'),fields:values,files}
    const body=new Blob([JSON.stringify(meta)+'\n',...parts],{type:'application/octet-stream'})
    const response=await fetch('/save',{method:'POST',body})
    const result=await response.json()
    if(!response.ok)throw Error(result.error)
    notice.textContent=''
    state=result
    modal.close()
    $('#search').value=''
    $('#message').textContent=action==='remove'?'Removed from the local site.':'Saved locally. Open the preview to review your changes.'
    render()
  }catch(error){notice.textContent=error.message}
  finally{busy=false;for(const node of form.elements)node.disabled=false}
}
form.onsubmit=event=>{event.preventDefault();submit(current.id?'edit':'create')}
$('#remove').onclick=()=>{if(confirm('Remove '+current.name+' and its local files? This does not delete cloud backups.'))submit('remove')}
$('#close').onclick=()=>modal.close()
modal.oncancel=event=>{if(busy)event.preventDefault()}
$('#add').onclick=()=>edit()
$('#search').oninput=render
for(const button of document.querySelectorAll('nav button'))button.onclick=()=>{
  kind=button.dataset.kind
  $('#search').value=$('#message').textContent=''
  render()
}
$('#sync').onclick=async()=>{
  if(!confirm('Upload this catalog’s private files to your configured Supabase project?'))return
  $('#sync').disabled=true
  $('#message').textContent='Syncing…'
  try{
    const result=await fetch('/sync',{method:'POST',headers:{'Content-Type':'application/octet-stream'}}).then(r=>r.json())
    $('#message').textContent=result.message||result.error
  }catch(error){$('#message').textContent=error.message}
  finally{$('#sync').disabled=false}
}
render()
