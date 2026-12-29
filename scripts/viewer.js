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
  const {scene:model}=await new GLTFLoader().loadAsync('assets/models/'+id+'.glb')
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
  camera.position.set(.53,.52,1).normalize().multiplyScalar(id==='scene'?14:13)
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
  return {reset:()=>controls.reset(),dispose(){
    controls.dispose();observer.disconnect()
    model.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})
    key.shadow.dispose();renderer.dispose()
  }}
}
