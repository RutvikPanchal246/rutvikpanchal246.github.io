// The browser worker and the local MCP server use this same GLB transform.
// The catalog uses flat-shaded, vertex-painted meshes with rigid bone assignments.
import {WebIO} from '@gltf-transform/core'
import {MeshoptSimplifier} from 'meshoptimizer/simplifier'
import {zipSync,strToU8} from 'fflate'

const io=new WebIO()
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const unit=v=>{const d=Math.hypot(...v);return d>1e-12?v.map(x=>x/d):[0,0,1]}
const edge=(a,b)=>a<b?a+':'+b:b+':'+a
function normal([a,b,c]){
  const [x,y,z]=sub(b,a),[i,j,k]=sub(c,a)
  return unit([y*k-z*j,z*i-x*k,x*j-y*i])
}

// Weld hard normals only within the same painted/skinned surface. Keep separate
// shells so tiny pieces like eyes, paws and fasteners never disappear together.
function geometry(primitive){
  const attrs=Object.fromEntries(primitive.listSemantics().map(k=>[k,primitive.getAttribute(k)]))
  if(primitive.getMode()!==4||primitive.listTargets().length||
    Object.keys(attrs).some(k=>!['POSITION','NORMAL','COLOR_0','JOINTS_0','WEIGHTS_0'].includes(k)))
    throw Error('This model needs a different attribute or morph-target pipeline.')
  const vertices=[],weld=new Map(),parent=[]
  function find(i){
    while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
    return i
  }
  const remap=Array.from({length:attrs.POSITION.getCount()},(_,i)=>{
    const p=attrs.POSITION.getElement(i,[])
    const extras={}
    for(const key of ['JOINTS_0','WEIGHTS_0','COLOR_0'])if(attrs[key])extras[key]=attrs[key].getElement(i,[])
    const key=p.map(x=>Math.round(x*1e6)).join()+':'+JSON.stringify(extras)
    if(!weld.has(key)){
      const id=vertices.length
      weld.set(key,id);parent.push(id);vertices.push({p,extras})
    }
    return weld.get(key)
  })
  const indices=primitive.getIndices()?.getArray()||remap.keys()
  const ids=Array.from(indices,i=>remap[i])
  const faces=[]
  for(let i=0;i<ids.length;i+=3){
    const face=ids.slice(i,i+3),[a,b,c]=face
    if(a===b||b===c||a===c)continue
    if(attrs.JOINTS_0 && face.some(j=>vertices[j].extras.WEIGHTS_0[0]!==1||
       vertices[j].extras.JOINTS_0[0]!==vertices[a].extras.JOINTS_0[0]))
      throw Error('Mixed bone influences require a different skinning pipeline.')
    parent[find(b)]=find(a);parent[find(c)]=find(a)
    faces.push(face)
  }
  const groups=new Map()
  for(const f of faces){
    const key=find(f[0])
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(f)
  }
  return {primitive,attrs,vertices,groups:[...groups.values()],count:ids.length/3}
}

function reduce(g,ratio){
  const positions=Float32Array.from(g.vertices.flatMap(v=>v.p))
  return g.groups.flatMap(faces=>{
    const target=Math.max(6,Math.round(faces.length*ratio))
    if(target>=faces.length)return faces
    const [indices]=MeshoptSimplifier.simplify(Uint32Array.from(faces.flat()),positions,3,target*3,1,['Sparse','Regularize'])
    if(indices.length<12)return faces
    const out=[]
    for(let i=0;i<indices.length;i+=3)out.push([indices[i],indices[i+1],indices[i+2]])
    return out
  })
}

// Adaptive Loop subdivision: split an edge on all incident triangles or none.
// Boundary vertices stay in place, including paint seams and open surfaces.
function resurface(g,ratio,smooth){
  const {vertices}=g
  const faces=g.groups.flat(),edges=new Map(),neighbors=vertices.map(()=>new Set())
  for(const f of faces)for(let i=0;i<3;i++){
    const a=f[i],b=f[(i+1)%3],key=edge(a,b)
    if(!edges.has(key)){
      const d=sub(vertices[a].p,vertices[b].p)
      edges.set(key,{a,b,opposite:[],size:dot(d,d)})
    }
    edges.get(key).opposite.push(f[(i+2)%3])
    neighbors[a].add(b);neighbors[b].add(a)
  }
  const boundary=new Set(),splits=new Map(),touched=new Uint32Array(vertices.length)
  let budget=Math.round(faces.length*(ratio-1))
  for(const [key,{a,b,opposite}] of [...edges].sort((x,y)=>y[1].size-x[1].size)){
    if(opposite.length!==2){boundary.add(a);boundary.add(b)}
    if(budget<=0)continue
    budget-=opposite.length
    const va=vertices[a],vb=vertices[b]
    let p=mix(va.p,vb.p,.5)
    if(opposite.length===2){
      const [c,d]=opposite
      p=mix(p,mix(vertices[c].p,vertices[d].p,.5),.25*smooth)
    }
    const extras={...va.extras}
    if(extras.COLOR_0)extras.COLOR_0=mix(extras.COLOR_0,vb.extras.COLOR_0,.5)
    splits.set(key,vertices.length);vertices.push({p,extras})
    touched[a]++;touched[b]++
  }
  const moved=neighbors.map((adj,i)=>{
    const p=vertices[i].p,n=adj.size
    if(!touched[i]||boundary.has(i)||n<3)return p
    const avg=[0,0,0]
    for(const j of adj)vertices[j].p.forEach((v,k)=>avg[k]+=v/n)
    const weight=5/8-(3/8+Math.cos(2*Math.PI/n)/4)**2
    return mix(p,avg,weight*smooth*touched[i]/n)
  })
  moved.forEach((p,i)=>{vertices[i].p=p})
  const result=[]
  for(const face of faces){
    let [a,b,c]=face
    const mids=face.map((v,i)=>splits.get(edge(v,face[(i+1)%3])))
    const count=mids.filter(x=>x!==undefined).length
    if(!count){result.push(face);continue}
    while(mids[0]===undefined||(count===2&&mids[1]===undefined)){
      ;[a,b,c]=[b,c,a];mids.push(mids.shift())
    }
    const [ab,bc,ca]=mids
    if(count===1)result.push([a,ab,c],[ab,b,c])
    if(count===2)result.push([a,ab,c],[ab,bc,c],[ab,b,bc])
    if(count===3)result.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca])
  }
  return result
}

function replace(doc,g,faces,smoothing){
  const {primitive,vertices,attrs}=g
  const normals=faces.map(f=>normal(f.map(i=>vertices[i].p)))
  const sums=vertices.map(()=>[0,0,0])
  if(smoothing)faces.forEach((face,i)=>{
    for(const v of face)for(let k=0;k<3;k++)sums[v][k]+=normals[i][k]
  })
  const values=Object.fromEntries(Object.keys(attrs).map(k=>[k,[]]))
  const ids=[],unique=new Map()
  faces.forEach((face,i)=>{
    for(const id of face){
      const v=vertices[id],n=smoothing?unit(mix(normals[i],unit(sums[id]),smoothing)):normals[i]
      const key=id+':'+n.map(x=>Math.round(x*1e5)).join()
      if(!unique.has(key)){
        unique.set(key,unique.size)
        values.POSITION.push(...v.p)
        values.NORMAL?.push(...n)
        for(const [name,data] of Object.entries(v.extras))values[name].push(...data)
      }
      ids.push(unique.get(key))
    }
  })
  const buffer=attrs.POSITION.getBuffer()
  for(const [key,old] of Object.entries(attrs)){
    const accessor=doc.createAccessor().setBuffer(buffer).setType(old.getType())
    const data=values[key]
    if(key==='JOINTS_0')accessor.setArray(new Uint16Array(data))
    else if(key==='COLOR_0'||key==='WEIGHTS_0'){
      accessor.setNormalized(true).setArray(Uint16Array.from(data,x=>Math.round(x*65535)))
    }else accessor.setArray(new Float32Array(data))
    primitive.setAttribute(key,accessor)
  }
  const Index=unique.size>65535?Uint32Array:Uint16Array
  primitive.setIndices(doc.createAccessor().setType('SCALAR').setBuffer(buffer).setArray(new Index(ids)))
}

export async function optimize(bytes,target,smooth=.8){
  if(!Number.isFinite(smooth)||smooth<0||smooth>1)throw Error('Smoothing must be between 0 and 1.')
  const doc=await io.readBinary(bytes)
  const root=doc.getRoot()
  const primitives=root.listMeshes().flatMap(mesh=>mesh.listPrimitives())
  const total=primitives.reduce((n,p)=>n+(p.getIndices()||p.getAttribute('POSITION')).getCount()/3,0)
  if(!Number.isInteger(target)||target<1||target>4*total||total>100000)throw Error('Choose a target between 1 and '+4*total+' triangles.')
  if(target===total)return {bytes,triangles:total}
  await MeshoptSimplifier.ready
  const ratio=target/total
  let triangles=0
  const original=new Set()
  for(const p of primitives){
    const g=geometry(p)
    for(const a of [...p.listAttributes(),p.getIndices()])if(a)original.add(a)
    const faces=ratio<1?reduce(g,ratio):resurface(g,ratio,smooth)
    replace(doc,g,faces,ratio>1?smooth:0)
    triangles+=faces.length
  }
  for(const a of original)if(a.listParents().every(p=>p===root))a.dispose()
  return {bytes:await io.writeBinary(doc),triangles}
}

export async function lodPack(bytes,id,target,smooth=.8){
  const files={},levels=[]
  for(const fraction of [1,.7,.45,.25]){
    const request=Math.max(1,Math.round(target*fraction))
    const result=await optimize(bytes,request,smooth)
    if(levels.length&&levels.at(-1).triangles<=result.triangles)continue
    const file=id+'-lod'+levels.length+'.glb'
    files[file]=result.bytes
    levels.push({file,triangles:result.triangles})
  }
  files['levels.json']=strToU8(JSON.stringify({id,target,smooth,levels},null,2))
  files['README.txt']=strToU8('Level 0 is the most detailed. Each GLB is standalone. Set switching distances in your engine. Source: https://rutvikpanchal246.github.io/models.html')
  return {entries:files,bytes:zipSync(files,{level:4,mtime:new Date(2000,0,1)}),levels}
}
