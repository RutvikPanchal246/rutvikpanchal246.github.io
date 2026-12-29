const $=id=>document.getElementById(id)
const all=selector=>document.querySelectorAll('.setup '+selector)
const projects={
  unity:{
    name:'Unity',folder:'Assets/BigBug',hint:'Folder containing Assets and ProjectSettings.',
    finish:'In Unity, use Tools → BigBug → Refresh Models. Select the GLB in Assets/BigBug, then choose Tools → BigBug → Place Selected Model.'
  },
  godot:{
    name:'Godot',folder:'res://BigBug',hint:'Folder containing project.godot.',
    finish:'In Godot, use Project → Tools → BigBug - Refresh Models. Open a 3D scene, select the GLB in res://BigBug and choose BigBug - Place Selected Model from the same menu.'
  },
  unreal:{
    name:'Unreal Engine',folder:'BigBug beside your .uproject',hint:'Folder containing your .uproject file. Do not select Content or Plugins.',
    finish:'In Unreal Editor, choose Tools → BigBug: Import New Models. This saves new assets in Content/BigBug, with one folder per model. Drag the imported meshes into your level. Existing model folders are skipped.'
  },
  blender:{
    name:'Blender',folder:'BigBug beside your .blend',hint:'Folder containing the saved .blend file. Enter the folder path only.',
    finish:'In Object Mode, open the 3D Viewport sidebar with N. In BigBug, click Refresh models and then Import pine. Each click adds a new copy to the scene. Save your .blend file to keep it.'
  }
}
let engine='unity',client='claude'
$('os').value=navigator.platform.startsWith('Win')?'windows':'unix'
function update(){
  const windows=$('os').value==='windows'
  const browse=engine==='browse',target=projects[engine]
  all('[data-engine]').forEach(el=>el.hidden=el.dataset.engine!==engine)
  all('[data-client]').forEach(el=>el.hidden=el.dataset.client!==client)
  all('.tabs button').forEach(b=>b.setAttribute('aria-pressed',[engine,client].includes(b.dataset.choice)))
  $('projectlabel').hidden=browse
  $('os').parentElement.hidden=client==='desktop'
  $('serverpath').placeholder=windows?'C:/Tools/bigbug-mcp':'/Users/you/Tools/bigbug-mcp'
  $('projectpath').placeholder=windows?'C:/Games/MyGame':'/Users/you/Games/MyGame'
  $('pathhint').textContent=target?.hint||''
  $('scope').textContent=browse?'Read-only access.':'This connection can add GLBs to '+target.folder+'. Only connect a trusted project.'
  $('prompt').textContent='Find a forest tree under 200 triangles in BigBug and '+(browse?'give me its GLB download link.':'import it into my '+target.name+' project.')
  $('finish').textContent=browse?'Open the returned link to save the file.':target.finish
  const config=$('config'),btn=config.nextElementSibling
  btn.disabled=true
  const path=id=>$(id).value.trim().replaceAll('\\','/').replace(/\/+$/,'')
  const root=path('serverpath'),project=path('projectpath')
  const valid=p=>/^(?:\/|[A-Za-z]:\/)/.test(p)&&!/[\x00-\x1f"'$`!;]/.test(p)
  if(!valid(root)||(!browse&&!valid(project))){
    config.textContent='Enter absolute paths above. Avoid quotes and shell special characters.'
    return
  }
  const args=[root+'/server.mjs',...browse?[]:['--project',project,'--engine',engine]]
  const command='node '+args.map(s=>s.startsWith('--')?s:'"'+s+'"').join(' ')
  if(client==='desktop')config.textContent=JSON.stringify({mcpServers:{bigbug:{command:'node',args}}},null,2)
  else if(client==='chatgpt'){
    const id=$('tunnel').value.trim()
    if(!/^tunnel_[a-zA-Z0-9_-]+$/.test(id)){
      config.textContent='Enter your tunnel ID above.'
      return
    }
    config.textContent="tunnel-client init --sample sample_mcp_stdio_local --profile bigbug --tunnel-id "+id+" --mcp-command '"+command+"'\ntunnel-client doctor --profile bigbug --explain\ntunnel-client run --profile bigbug"
  }else config.textContent=(client==='codex'?'codex mcp add bigbug -- ':'claude mcp add --transport stdio --scope user bigbug -- ')+command
  btn.disabled=false
}
all('.tabs button').forEach(btn=>btn.onclick=()=>{
  if(btn.parentElement.id==='engine')engine=btn.dataset.choice
  else client=btn.dataset.choice
  update()
})
all('input, select').forEach(el=>el.oninput=update)
all('.command button').forEach(b=>b.onclick=async()=>{
  const text=b.previousElementSibling.textContent
  try{
    await navigator.clipboard.writeText(text)
    b.textContent='Copied'
    setTimeout(()=>b.textContent='Copy',1300)
  }catch{window.prompt('Copy this text',text)}
})
update()
