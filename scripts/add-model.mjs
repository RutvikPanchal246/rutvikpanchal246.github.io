// Register a standalone, self-contained, triangle-mesh GLB.
import fs from 'node:fs'
import validator from 'gltf-validator'
const [id,name,category]=process.argv.slice(2)
if(!/^[a-z][a-z0-9-]*$/.test(id||'')||!name||!category)throw Error('Usage: npm run add-model -- id "Display name" "Category"')
const folder='assets/models/',catalog=folder+'catalog.json'
const list=JSON.parse(fs.readFileSync(catalog))
if(list.some(m=>m.id===id))throw Error('ID already registered')
const bytes=fs.readFileSync(folder+id+'.glb')
const report=await validator.validateBytes(new Uint8Array(bytes))
if(report.issues.numErrors||bytes.toString('ascii',0,4)!=='glTF')throw Error(JSON.stringify(report.issues))
const data=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
if([...(data.images||[]),...(data.buffers||[])].some(item=>item.uri))throw Error('Embed all textures and buffers in the GLB')
let triangles=0
function visit(index){
  const node=data.nodes[index]
  if(node.mesh!==undefined)for(const prim of data.meshes[node.mesh].primitives){
    if((prim.mode??4)!==4)throw Error('Only triangle primitives are supported')
    triangles+=data.accessors[prim.indices??prim.attributes.POSITION].count/3
  }
  node.children?.forEach(visit)
}
data.scenes[data.scene??0].nodes.forEach(visit)
if(!triangles)throw Error('No triangles found')
list.push({id,name,category,triangles,zip:fs.existsSync(folder+id+'.zip')})
fs.writeFileSync(catalog,JSON.stringify(list,null,2)+'\n')
console.log('Registered',name,'with',triangles,'triangles. Run npm run render --',id)
