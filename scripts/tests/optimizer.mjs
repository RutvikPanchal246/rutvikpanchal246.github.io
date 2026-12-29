import fs from 'node:fs'
import assert from 'node:assert/strict'
import validator from 'gltf-validator'
import {unzipSync} from 'fflate'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {AnimationMixer,Vector3} from 'three'
import {optimize,lodPack} from '../../assets/optimizer.mjs'
const parse=bytes=>new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
function rig(asset){
 let skin
 asset.scene.traverse(m=>{if(m.isSkinnedMesh)skin=m})
 if(!skin)return null
 const joints=skin.geometry.attributes.skinIndex
 const weights=skin.geometry.attributes.skinWeight
 const used=new Set()
 for(let i=0;i<joints.count;i++){
  assert.equal(weights.getX(i),1)
  used.add(joints.getX(i))
 }
 return {
  bones:skin.skeleton.bones.map(b=>[b.name,b.parent?.name]),
  bind:skin.skeleton.boneInverses.map(m=>m.elements),
  used:[...used].sort(),
  clips:asset.animations.map(a=>[a.name,a.duration,a.tracks.map(t=>[t.name,t.times,t.values])])
 }
}
let count=0
for(const {id,triangles:n} of JSON.parse(fs.readFileSync('assets/models/catalog.json'))){
 const b=fs.readFileSync('assets/models/'+id+'.glb')
 const original=rig(await parse(b))
 async function verify(bytes,triangles){
  const {issues}=await validator.validateBytes(bytes)
  assert.equal(issues.numWarnings+issues.numErrors,0,id+' '+JSON.stringify(issues.messages.slice(0,2)))
  const gltf=await parse(bytes)
  assert.deepEqual(rig(gltf),original,id+' changed skin or animation data')
  let total=0,skin
  gltf.scene.traverse(m=>{
   if(m.isMesh)total+=(m.geometry.index||m.geometry.attributes.position).count/3
   if(m.isSkinnedMesh)skin=m
  })
  assert.equal(total,triangles)
  const mixer=new AnimationMixer(gltf.scene)
  for(const clip of gltf.animations){
   const sample=t=>{
    mixer.setTime(t);gltf.scene.updateMatrixWorld(true);skin.skeleton.update()
    return skin.getVertexPosition(0,new Vector3())
   }
   const action=mixer.clipAction(clip).play()
   assert.ok(sample(0).distanceTo(sample(clip.duration*.125))>.00001,id+' '+clip.name)
   action.stop()
  }
  count++
 }
 const pack=await lodPack(b,id,n)
 const files=unzipSync(pack.bytes)
 assert.equal(pack.levels.length,4)
 for(const {file,triangles} of pack.levels)await verify(files[file],triangles)
 for(const ratio of [.1,.5,1.5,2,4]){
  const {bytes,triangles}=await optimize(b,Math.ceil(n*ratio),ratio===4?1:.8)
  assert.ok(ratio>1?triangles>n:triangles<n)
  await verify(bytes,triangles)
 }
 const flat=await optimize(b,n*4,0)
 const smooth=await optimize(b,n*4,1)
 assert.notDeepEqual(flat.bytes,smooth.bytes)
 console.log(id,pack.levels.map(l=>l.triangles))
}
console.log(count+' variants validated')
