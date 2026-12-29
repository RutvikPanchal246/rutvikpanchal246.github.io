import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js'
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js'
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import {createMcpExpressApp} from '@modelcontextprotocol/sdk/server/express.js'
import {z} from 'zod'
import {parseArgs} from 'node:util'
import {createHash,randomUUID} from 'node:crypto'
import {readFile,readdir,realpath,stat,lstat,mkdir,writeFile,link,unlink} from 'node:fs/promises'
import {join,isAbsolute} from 'node:path'

const {values:args}=parseArgs({options:{
  project:{type:'string'},engine:{type:'string'},offline:{type:'boolean'},http:{type:'boolean'},port:{type:'string',default:'8787'}
}})
const base='https://rutvikpanchal246.github.io/assets/models/'
const download='https://rutvikpanchal246.github.io/login.html?asset=models/'
const slug=z.string().regex(/^[a-z][a-z0-9-]{0,63}$/)
const schema=z.array(z.object({
  id:slug,name:z.string().max(150),category:z.string().max(100),triangles:z.number().int().positive(),
  zip:z.boolean(),animations:z.array(z.string()).optional(),tags:z.array(z.string()),bytes:z.number().int().positive().max(64000000),
  sha256:z.string().regex(/^[a-f0-9]{64}$/)
})).nonempty()
const local=await stat(new URL('./models/',import.meta.url)).then(()=>new URL('./models/',import.meta.url),()=>new URL('../../.private/models/',import.meta.url))
const snapshot=schema.parse(JSON.parse(await readFile(new URL(local.pathname.endsWith('/.private/models/')?'../../assets/models/library.json':'library.json',local))))
const hash=data=>createHash('sha256').update(data).digest('hex')
async function fetchBytes(file,limit){
  const res=await fetch(base+file,{redirect:'error',signal:AbortSignal.timeout(15000)})
  if(!res.ok||Number(res.headers.get('content-length'))>limit)throw Error('Asset service unavailable')
  const chunks=[]
  let size=0
  for await(const chunk of res.body){
    size+=chunk.length
    if(size>limit)throw Error('Download exceeds expected size')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
let library,expires=0
async function catalog(){
  if(Date.now()<expires)return library
  library=snapshot
  if(!args.offline){
    try{library=schema.parse(JSON.parse(await fetchBytes('library.json',4000000)))}
    catch{console.error('Using bundled BigBug catalog')}
  }
  expires=Date.now()+300000
  return library
}
async function asset(id){
  const item=(await catalog()).find(m=>m.id===id)
  if(!item)throw Error('Unknown model ID. Use search_models first.')
  return item
}
function details(m){
  return {...m,glb:download+m.id+'.glb',preview:base+m.id+'.webp',pack:m.zip?download+m.id+'.zip':null}
}
async function projectInfo(path){
  if(!path&&!args.engine)return null
  if(!path||!isAbsolute(path)||args.http)throw Error('Use an absolute project folder in stdio mode only.')
  const root=await realpath(path)
  const entries=await readdir(root,{withFileTypes:true})
  const has=suffix=>entries.some(f=>f.isFile()&&f.name.toLowerCase().endsWith(suffix))
  const markers=[
    ['Godot',entries.some(f=>f.isFile()&&f.name==='project.godot')],
    ['Unity',entries.some(f=>f.isDirectory()&&f.name==='Assets')&&
      (await stat(join(root,'ProjectSettings/ProjectVersion.txt')).catch(()=>null))?.isFile()],
    ['Unreal',has('.uproject')],
    ['Blender',has('.blend')]
  ]
  const matches=markers.filter(([name,found])=>found&&(!args.engine||name.toLowerCase()===args.engine))
  if(matches.length!==1)throw Error('Choose a matching project folder and specify --engine unity, godot, unreal or blender if ambiguous.')
  const engine=matches[0][0]
  return {root,engine,folder:engine==='Unity'?'Assets/BigBug':'BigBug'}
}
const project=await projectInfo(args.project)
const nextStep={
  Blender:'In Blender Object Mode, open the BigBug sidebar and click Import for this model.',
  Unreal:'In Unreal Editor use Tools > BigBug: Import New Models to create Content/BigBug assets.',
  Unity:'Use Tools > BigBug > Refresh Models in Unity.',
  Godot:'Use Project > Tools > BigBug - Refresh Models in Godot.'
}
async function install({id}){
  const model=await asset(id)
  const {root,folder,engine}=project
  const dir=join(root,folder),filename=id+'.glb',dest=join(dir,filename)
  if(await realpath(root)!==root)throw Error('Project path changed')
  if(engine==='Unity'&&!(await lstat(join(root,'Assets'))).isDirectory())throw Error('Invalid Assets folder')
  await mkdir(dir).catch(e=>{if(e.code!=='EEXIST')throw e})
  if(!(await lstat(dir)).isDirectory()||await realpath(dir)!==dir)throw Error('Refusing redirected folder')
  const bundled=snapshot.some(m=>m.id===id&&m.sha256===model.sha256)
  if(!bundled)throw Error('Sign in and download the updated MCP pack to import this model.')
  const data=await readFile(new URL(filename,local))
  if(data.length!==model.bytes||hash(data)!==model.sha256||data.toString('ascii',0,4)!=='glTF')
    throw Error('Invalid model or checksum mismatch')
  // Publish only complete files. A hard link fails atomically if the destination exists.
  const temp=join(dir,'.'+randomUUID()+'.tmp')
  await writeFile(temp,data,{flag:'wx'})
  try{
    await link(temp,dest)
  }catch(e){
    if(e.code!=='EEXIST')throw e
    if(!(await lstat(dest)).isFile()||hash(await readFile(dest))!==model.sha256)
      throw Error('Existing asset differs. No files overwritten.')
    return {engine,path:folder+'/'+filename,status:'already present',next:nextStep[engine]}
  }finally{await unlink(temp)}
  return {engine,path:folder+'/'+filename,status:'GLB staged',next:nextStep[engine]}
}
function create(){
  const server=new McpServer({name:'bigbug-assets',version:'1.3.0'})
  function tool(name,description,inputSchema,fn,write=false){
    server.registerTool(name,{description,inputSchema,annotations:{
      readOnlyHint:!write,destructiveHint:false,idempotentHint:true,openWorldHint:true
    }},async input=>{
      try{return {content:[{type:'text',text:JSON.stringify(await fn(input))}]}}
      catch(error){return {isError:true,content:[{type:'text',text:error.code?'File operation failed: '+error.code:error.message}]}}
    })
  }
  tool('search_models','Find free 3D models by name, ID, category or tags. Omit filters to browse.',{
    query:z.string().max(120).optional(),category:z.string().optional(),max_triangles:z.number().int().positive().optional(),
    offset:z.number().int().nonnegative().optional()
  },async({query='',category,max_triangles=Infinity,offset=0})=>{
    const words=query.toLowerCase().trim().split(/[\s_-]+/)
    const found=(await catalog()).filter(m=>{
      const text=[m.id,m.name,m.category,...m.tags].join(' ').toLowerCase()
      return (!category||category.toLowerCase()===m.category.toLowerCase())&&m.triangles<=max_triangles&&words.every(w=>text.includes(w))
    })
    return {total:found.length,models:found.slice(offset,offset+25).map(details)}
  })
  tool('get_model_details','Get mesh size, preview, checksum and available file URLs.',{id:slug},async({id})=>details(await asset(id)))
  tool('download_model','Return a direct download link for a model or ZIP. Animal ZIPs include editable Blender sources. Does not write files.',{
    id:slug,format:z.enum(['glb','zip']).optional()
  },async({id,format='glb'})=>{
    const model=await asset(id)
    if(format==='zip'&&!model.zip)throw Error('No ZIP for this model')
    return {url:download+id+'.'+format}
  })
  if(project)tool('import_model','Save a catalog GLB in the configured '+project.engine+' project under '+project.folder+'. Never overwrites or edits scenes.',{id:slug},install,true)
  return server
}
if(!args.http){
  await create().connect(new StdioServerTransport())
}else{
  const app=createMcpExpressApp()
  app.post('/mcp',async(req,res)=>{
    const server=create()
    const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true})
    res.on('close',()=>server.close())
    await server.connect(transport)
    await transport.handleRequest(req,res,req.body)
  })
  app.all('/mcp',(_,res)=>res.sendStatus(405))
  const listener=app.listen(Number(args.port),'127.0.0.1',()=>console.error('http://127.0.0.1:'+listener.address().port+'/mcp'))
}
