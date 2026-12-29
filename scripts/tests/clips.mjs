import fs from 'node:fs'
import assert from 'node:assert/strict'
import validator from 'gltf-validator'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {AnimationMixer,Box3,Vector3} from 'three'
const models=JSON.parse(fs.readFileSync('assets/models/catalog.json'))
for(const {id,animations,triangles} of models.filter(m=>m.animations)){
 const glb=fs.readFileSync('.private/models/'+id+'.glb')
 const {issues}=await validator.validateBytes(glb)
 assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues))
 const asset=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'')
 assert.deepEqual(asset.animations.map(a=>a.name).sort(),animations.slice().sort())
 let mesh
 asset.scene.traverse(o=>{if(o.isSkinnedMesh)mesh=o})
 assert.equal(mesh.geometry.index.count,triangles*3)
 const mixer=new AnimationMixer(asset.scene)
 for(const clip of asset.animations){
  const action=mixer.clipAction(clip).play()
  const sample=t=>{
   mixer.setTime(t)
   asset.scene.updateMatrixWorld(true)
   mesh.skeleton.update()
   const bounds=new Box3().setFromObject(asset.scene,true)
   assert.ok(Number.isFinite(bounds.min.z))
   return mesh.getVertexPosition(0,new Vector3())
  }
  const initial=sample(0)
  assert.ok(initial.distanceTo(sample(clip.duration*.125))>.0001,id+' '+clip.name)
  assert.ok(initial.distanceTo(sample(clip.duration-.00001))<.001)
  action.stop()
 }
 console.log(id,triangles,'triangles, animated skin verified')
}
