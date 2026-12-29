import fs from 'node:fs'
import validator from 'gltf-validator'

export async function inspectModel(bytes){
  if(bytes.length>64000000)throw Error('The MCP server supports GLBs up to 64 MB')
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
  const animations=(data.animations||[]).map((clip,i)=>clip.name||'animation_'+i)
  return animations.length?{triangles,animations}:{triangles}
}

if(process.argv[2]==='--inspect'){
  try{console.log(JSON.stringify(await inspectModel(fs.readFileSync(process.argv[3]))))}
  catch(error){console.error(error.message.slice(0,500));process.exitCode=1}
}
