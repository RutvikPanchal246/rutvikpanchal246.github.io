import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'

export async function show(canvas,id) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(30,1,.01,1000)
  const controls=new OrbitControls(camera,canvas)
  controls.enablePan=false
  const source=await (await fetch('assets/models/'+id+'.glb')).arrayBuffer()
  const loader=new GLTFLoader()
  const {scene:model,animations,parser}=await loader.parseAsync(source,'')
  // Keep the active skeleton, action clock, camera and controls while comparing meshes.
  const slots=[]
  const keyFor=(parser,m)=>{
    const {meshes,primitives}=parser.associations.get(m)
    return meshes+':'+primitives
  }
  model.traverse(m=>{
    if(m.isMesh)slots.push({m,key:keyFor(parser,m),original:m.geometry})
  })
  model.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true})
  const bounds=new T.Box3().setFromObject(model)
  const size=bounds.getSize(new T.Vector3()), scale=5/Math.max(...size.toArray())
  const pivot=new T.Group()
  model.position.sub(bounds.getCenter(new T.Vector3()))
  pivot.add(model);pivot.scale.setScalar(scale);scene.add(pivot)
  const key=new T.DirectionalLight(0xffeed9,2.27)
  key.position.set(-4,9,5)
  key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  key.shadow.normalBias=.013
  const rim=new T.DirectionalLight(0xfff6cf,1.6)
  rim.position.set(3,5,-5)
  scene.add(new T.HemisphereLight(0xfffaff,0xe4d6ff,1.67),key,rim)
  camera.position.set(...(animations.length?[1.25,.42,1]:[.53,.52,1])).normalize().multiplyScalar(id==='scene'?14:animations.length?11.6:13)
  controls.minDistance=4;controls.maxDistance=28;controls.update();controls.saveState()
  function draw(){renderer.render(scene,camera)}
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.fov=30/Math.min(1,camera.aspect)
    camera.updateProjectionMatrix()
    draw()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas);resize()
  controls.addEventListener('change',draw)
  const mixer=new T.AnimationMixer(model)
  let frame=0,playing=false,last=0
  function tick(now){
    if(!playing)return
    if(now-last>=1000/30){
      mixer.update(Math.min((now-last)/1000,.1))
      last=now
      draw()
    }
    frame=requestAnimationFrame(tick)
  }
  function play(enabled){
    cancelAnimationFrame(frame)
    playing=enabled
    last=performance.now()
    if(enabled)frame=requestAnimationFrame(tick)
  }
  function select(name){
    mixer.stopAllAction()
    mixer.clipAction(animations.find(a=>a.name===name)).reset().play()
    mixer.update(0)
    draw()
  }
  function compare(original){
    for(const s of slots){
      s.m.geometry=original||!s.variant?s.original:s.variant
      if(s.m.isSkinnedMesh)s.m.boundingSphere=null
    }
    draw()
  }
  function wire(enabled){
    for(const {m} of slots)m.material.wireframe=enabled
    draw()
  }
  async function preview(bytes,current){
    if(!bytes){compare(true);return}
    const parsed=await loader.parseAsync(bytes.buffer,'')
    const replacements=new Map()
    parsed.scene.traverse(m=>{
      if(!m.isMesh)return
      replacements.set(keyFor(parsed.parser,m),m.geometry)
      m.material.dispose()
      m.skeleton?.dispose()
    })
    if(!current()||slots.some(s=>!replacements.has(s.key))){
      for(const g of replacements.values())g.dispose()
      if(current())throw Error('Preview geometry does not match this model.')
      return
    }
    for(const s of slots){
      s.variant?.dispose()
      s.variant=replacements.get(s.key)
    }
    compare(false)
  }
  return {source,compare,wire,preview,reset:()=>controls.reset(),clips:animations.map(a=>a.name),play,select,dispose(){
    play(false)
    mixer.stopAllAction()
    mixer.uncacheRoot(model)
    controls.dispose();observer.disconnect()
    for(const {m,variant,original} of slots){variant?.dispose();original.dispose();m.material.dispose();m.skeleton?.dispose()}
    key.shadow.dispose();renderer.dispose()
  }}
}
