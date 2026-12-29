import test from 'node:test'
import assert from 'node:assert/strict'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {mkdtemp,mkdir,writeFile,readFile,rm,symlink} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'

const script=fileURLToPath(new URL('server.mjs',import.meta.url))
async function connect(t,path,http,engine){
  const client=new Client({name:'bigbug-check',version:'1.0.0'})
  const transport=http?new StreamableHTTPClientTransport(http):new StdioClientTransport({
    command:process.execPath,args:[script,'--offline',...path?['--project',path]:[],...engine?['--engine',engine]:[]]
  })
  await client.connect(transport)
  t.after(()=>client.close())
  return client
}
const call=(client,name,args={})=>client.callTool({name,arguments:args})
const result=r=>{assert.ok(!r.isError,r.content[0].text);return JSON.parse(r.content[0].text)}
async function project(t,engine='Godot'){
  const dir=await mkdtemp(join(tmpdir(),'BigBug test '))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  if(engine==='Unity'){
    await mkdir(join(dir,'Assets'))
    await mkdir(join(dir,'ProjectSettings'))
    await writeFile(join(dir,'ProjectSettings','ProjectVersion.txt'),'m_EditorVersion: 2022.3')
  }else{
    const marker={Godot:'project.godot',Unreal:'MyGame.uproject',Blender:'MyScene.blend'}[engine]
    await writeFile(join(dir,marker),'test project')
  }
  return dir
}

test('catalog-only stdio exposes no writes and filters by tags and budget',async t=>{
  const c=await connect(t)
  assert.equal((await c.listTools()).tools.length,5)
  assert.equal(result(await call(c,'search_models',{query:'forest',max_triangles:200})).models[0].id,'pine')
  assert.equal(result(await call(c,'get_model_details',{id:'pine'})).triangles,164)
  assert.match(result(await call(c,'download_model',{id:'pine',format:'zip'})).url,/pine\.zip$/)
  assert.ok((await call(c,'get_model_details',{id:'nonexistent'})).isError)
  const animals=result(await call(c,'search_models',{query:'animated',category:'Animals'}))
  assert.ok(animals.total>=6)
  assert.deepEqual(animals.models.find(m=>m.id==='fox').animations,['Idle','Walk','Run','Forage'])
})
for(const engine of ['Unity','Godot','Unreal','Blender']){
  test(engine+' scoped GLB import and overwrite protection',async t=>{
    const dir=await project(t,engine),c=await connect(t,dir,null,engine.toLowerCase())
    assert.equal((await c.listTools()).tools.length,6)
    const run=id=>call(c,'import_model',{id})
    assert.ok((await run('../escape')).isError)
    const folder=join(dir,engine==='Unity'?'Assets/BigBug':'BigBug')
    const models=result(await call(c,'search_models')).models
    for(const m of models){
      assert.equal(result(await run(m.id)).engine,engine)
      assert.equal((await readFile(join(folder,m.id+'.glb'))).length,m.bytes)
    }
    assert.equal(result(await run('pine')).status,'already present')
    const path=join(folder,'pine.glb')
    await writeFile(path,'local edits')
    assert.ok((await run('pine')).isError)
    assert.equal(await readFile(path,'utf8'),'local edits')
  })
}
test('choosing Blender in a mixed project uses the adjacent folder',async t=>{
  const dir=await project(t,'Unity')
  await writeFile(join(dir,'scene.blend'),'test')
  const c=await connect(t,dir,null,'blender')
  const response=result(await call(c,'import_model',{id:'pine'}))
  assert.equal(response.engine,'Blender')
  assert.equal(response.path,'BigBug/pine.glb')
})
test('redirected asset directory rejected',async t=>{
  const dir=await project(t),c=await connect(t,dir)
  await symlink(dir,join(dir,'BigBug'),'junction')
  assert.ok((await call(c,'import_model',{id:'pine'})).isError)
})
test('loopback HTTP MCP catalog',async t=>{
  const child=spawn(process.execPath,[script,'--offline','--http','--port','0'])
  t.after(()=>child.kill())
  const [line]=await once(child.stderr,'data')
  const c=await connect(t,null,new URL(line.toString().trim()))
  assert.equal((await c.listTools()).tools.length,5)
  assert.ok(result(await call(c,'search_models')).total>=7)
})

test('read-only geometry preview returns a reproducible link',async t=>{
  const c=await connect(t)
  const r=result(await call(c,'optimize_model',{id:'fox',target_triangles:3296,smoothing:95}))
  assert.equal(r.triangles,3296)
  assert.equal(new URL(r.preview).searchParams.get('smooth'),'95')
  assert.ok((await call(c,'optimize_model',{id:'fox',target_triangles:999999})).isError)
})
test('export edited GLBs and a repeatable LOD pack without modifying originals',async t=>{
  const dir=await project(t),c=await connect(t,dir)
  const args={id:'fox',target_triangles:824,save_to_project:true}
  const glb=result(await call(c,'optimize_model',args))
  assert.ok(glb.triangles<1648)
  assert.equal((await readFile(join(dir,glb.path))).length,glb.bytes)
  const pack=result(await call(c,'generate_lods',args))
  assert.equal(pack.levels[0].triangles,glb.triangles)
  assert.ok(pack.files.length>=3)
  assert.equal((await readFile(join(dir,pack.archive))).toString('ascii',0,2),'PK')
  const again=result(await call(c,'generate_lods',args))
  assert.equal(again.files[0].status,'already present')
  const up=result(await call(c,'import_model',{id:'fox',target_triangles:6592}))
  assert.equal(up.triangles,6592)
})
