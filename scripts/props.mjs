import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {writeFileSync as write,readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import validator from 'gltf-validator'

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const folder='assets/models/', pi=Math.PI, wood=0x86432d, bark=0x502e30, brass=0xffb42c
let root, seed=53
const rand=()=> (seed=seed*16807%2147483647)/2147483647
function mesh(g,c,x,y,z) {
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.89}))
  m.position.set(x,y,z)
  root.add(m)
  return m
}
const box=(c,x,y,z,w,h,d,r=0)=>mesh(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z)
const cone=(c,x,y,z,t,b,h,n=9)=>mesh(new T.CylinderGeometry(t,b,h,n),c,x,y,z)
function rock(c,x,y,z,r,s=1) {
  const m=mesh(new T.DodecahedronGeometry(r),c,x,y,z)
  m.rotation.y=rand()*pi
  m.scale.y=s
  return m
}
function pole(c,a,b,r,n=8){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p)
  const m=cone(c,...p.lerp(q,.5).toArray(),r,r,v.length(),n)
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
}
function pine(){
  cone(wood,0,.48,0,.12,.2,.96)
  ;[0x087666,0x0c9970,0x37b975,0x86d957].forEach((c,i)=>{
    cone(c,0,1.11+i*.5,0,.03,.95-i*.136,1.24,8).rotation.y=i*.43
  })
}
function tent(){
  for(const s of [-1,1]){
    box(0xff8726,.67*s,1,0,.12,2.41,2.5,.04).rotation.z=s*.59
    for(const z of [-1.22,1.22]){
      pole(0xffdc81,[1.39*s,.03,z],[-.15*s,2.29,z],.069)
      pole(bark,[1.45*s,0,z],[-.17*s,2.32,z],.039)
    }
    box(0xffbf36,1.32*s,.12,0,.21,.24,2.55,.04)
    for(const z of [-.85,.85]){
      pole(0xfff4ca,[1*s,.52,z],[1.74*s,.06,z],.016)
      cone(wood,1.74*s,.1,z,.045,.045,.2)
    }
  }
  pole(wood,[0,2,-1.42],[0,2,1.42],.08)
  for(const [w,h,z,c] of [[1.32,2,1.19,0xffbb32],[1,1.68,1.2,0xffe193],[.89,1.52,1.21,0x41283a]]){
    const g=new T.Shape()
    g.moveTo(-w,0);g.lineTo(w,0);g.lineTo(0,h)
    mesh(new T.ExtrudeGeometry(g,{depth:.02,bevelEnabled:false}),c,0,0,z)
  }
  box(0xe25327,0,.049,0,2.7,.098,2.58)
}
function fire(){
  for(let i=0;i<10;i++){
    const a=i*pi/5
    rock([0x757489,0x9394a3,0x595768][i%3],Math.sin(a)*.76,.14,Math.cos(a)*.76,.245,.66)
  }
  for(let i=0;i<5;i++){
    const x=Math.sin(i*1.26),z=Math.cos(i*1.26)
    pole(wood,[.68*x,.22,.68*z],[0,.59,0],.132)
    pole(0xffb869,[.69*x,.215,.69*z],[.71*x,.2,.71*z],.11)
    cone(0xff5116,.25*x,.68,.25*z,0,.245,.88,6).rotation.z=.35*x
  }
  cone(0xff9219,0,1,0,0,.43,1.45,7).rotation.z=-.13
  cone(0xffe23a,0,.79,.29,0,.26,.9,6)
  for(let i=0;i<5;i++) box(brass,rand()-.5,1.42+rand()*.66,rand()-.5,.077,.14,.077).rotation.z=.45
}
function chest(){
  for(let i=0;i<4;i++)box(i%2?0xb65326:0xd16c2b,0,.14+i*.26,0,1.97,.252,1.14,.03)
  cone(0xc95923,0,1,0,.58,.58,1.97,12).rotation.z=pi/2
  for(const x of [-.76,.76]){
    box(brass,x,.54,0,.19,1.06,1.23,.03)
    cone(brass,x,1,0,.62,.62,.19,12).rotation.z=pi/2
    for(const y of [.21,.72]) rock(0xffe46e,x,y,.62,.062)
  }
  for(const y of [.079,.94])box(bark,0,y,0,2.02,.13,1.21,.02)
  box(brass,0,.88,.64,.45,.42,.14,.055)
  cone(bark,0,.92,.72,.074,.074,.03).rotation.x=pi/2
  box(bark,0,.84,.72,.065,.12,.03)
}
function mushrooms(){
  for(const [x,z,s] of [[0,0,1],[-.52,.42,.55],[.55,.36,.4]]){
    cone(0xffebbf,x,.33*s,z,.11*s,.19*s,.66*s)
    cone(0xef3439,x,.8*s,z,.19*s,.56*s,.47*s)
    cone(0xff7541,x,1.07*s,z,0,.19*s,.07*s)
    for(let i=0;i<6;i++) rock(0xfff9e8,x+.36*s*Math.cos(i*1.05),.81*s,z+.36*s*Math.sin(i*1.05),.085*s)
  }
}
function lantern(){
  for(const y of [.12,1.17]) cone(0x224559,0,y,0,.49,.52,.24)
  cone(0xffce46,0,.65,0,.37,.37,.9)
  cone(0x14726e,0,1.39,0,.21,.55,.32)
  for(const x of [-.31,.31])for(const z of [-.31,.31])cone(0x183949,x,.64,z,.044,.044,.93)
  mesh(new T.TorusGeometry(.29,.045,6,16),brass,0,1.78,0)
}
function scene(){
  box(0x884b42,0,-.86,0,6.78,1.36,5.65,.59)
  box(0xc47a47,0,-.44,0,6.96,.72,5.84,.31)
  box(0x65b240,0,-.21,0,7.05,.52,5.94,.25)
  box(0xa7db43,0,-.09,0,7.12,.36,6,.18)
  function put(fn,x,z,s,a=0){
    const parent=root
    root=new T.Group();fn();root.position.set(x,.09,z);root.scale.setScalar(s);root.rotation.y=a
    parent.add(root);root=parent
  }
  put(pine,-2.51,-1.67,1.35);put(pine,-1.43,-2.26,.91)
  put(pine,2.38,-1.64,1.05);put(pine,2.9,-.48,.62)
  put(tent,-.34,-.67,1.14,.26);put(fire,.79,1.55,.82)
  put(chest,-1.66,1.49,.68,.62);put(lantern,1.94,.21,.52)
  put(mushrooms,2.83,1.5,.75);put(mushrooms,-2.75,.54,.64)
  for(let i=0;i<74;i++){
    const x=rand()*6.6-3.3,z=rand()*5.5-2.75
    if(Math.abs(x)<2.45 && Math.abs(z)<2.19)continue
    if(i%3===0)rock(0x878897,x,.12,z,.12+rand()*.31,.84)
    else for(const j of [-1,0,1])cone(i%2?0x4daf38:0x7ec636,x+j*.08,.21,z,0,.075,.24+rand()*.28,4).rotation.z=-j*.42
  }
  for(let i=0;i<20;i++)box(0x603943,rand()*5.95-3,-.9+rand()*.36,2.826,.1+rand()*.25,.105,.04)
}
// Bake transforms and merge flat-shaded faces by material for efficient imports.
function bake(){
  const colors=new Map(), out=new T.Group()
  root.updateMatrixWorld()
  root.traverse(m=>{
    if(!m.isMesh)return
    const key=m.material.color.getHex()
    if(!colors.has(key))colors.set(key,[])
    const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry
    colors.get(key).push(...g.applyMatrix4(m.matrixWorld).attributes.position.array)
  })
  for(const [color,verts] of colors){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals()
    out.add(new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.88})))
  }
  return out
}
const tmp=mkdtempSync('/tmp/woodland-')+'/'
const list=[]
for(const [fn,name,category] of [[tent,'Trail tent','Camping'],[pine,'Alpine pine','Nature'],[chest,'Treasure chest','Adventure'],[fire,'Campfire','Camping'],[mushrooms,'Forest mushrooms','Nature'],[lantern,'Trail lantern','Camping'],[scene,'Woodland camp','Scenes']]){
  root=new T.Group();fn()
  const model=bake(), id=fn.name, base='.private/models/'+id
  const glb=new Uint8Array(await new GLTFExporter().parseAsync(model,{binary:true}))
  const report=await validator.validateBytes(glb)
  if(report.issues.numErrors)throw Error(JSON.stringify(report.issues))
  write(base+'.glb',glb)
  let obj='mtllib '+id+'.mtl\n',mtl='',n=1
  for(const m of model.children){
    const color=m.material.color.clone().convertLinearToSRGB().toArray().join(' ')
    mtl+='newmtl c'+n+'\nKd '+color+'\n\n'
    obj+='usemtl c'+n+'\n'
    const v=m.geometry.attributes.position.array
    for(let i=0;i<v.length;i+=9){
      for(let j=i;j<i+9;j+=3)obj+='v '+v.slice(j,j+3).join(' ')+'\n'
      obj+='f '+n+' '+(n+1)+' '+(n+2)+'\n';n+=3
    }
  }
  write(tmp+id+'.obj',obj);write(tmp+id+'.mtl',mtl)
  execFileSync('zip',['-jq',base+'.zip',tmp+id+'.obj',tmp+id+'.mtl',base+'.glb',folder+'LICENSE.txt'])
  list.push({id,name,category,triangles:(n-1)/3,zip:true})
}
rmSync(tmp,{recursive:true})
const manifest=folder+'catalog.json'
const extra=existsSync(manifest)?JSON.parse(readFileSync(manifest)).filter(m=>!list.some(x=>x.id===m.id)):[]
write(manifest,JSON.stringify([...list,...extra],null,2)+'\n')
