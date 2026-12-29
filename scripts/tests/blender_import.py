"""Run from repository root with Blender 4.5 bpy, Node and the MCP package installed."""
from pathlib import Path
import subprocess
import tempfile
import sys
from zipfile import ZipFile
import bpy

with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    with ZipFile(".private/connect/bigbug-blender.zip") as addon:
        addon.extractall(root)
    sys.path.insert(0, tmp)
    import bigbug_assets
    bigbug_assets.register()
    bpy.ops.wm.save_as_mainfile(filepath=str(root / "example.blend"))
    subprocess.run(["node", "--input-type=module", "-", tmp], cwd="connectors/server", check=True,
                   text=True, input="""
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
const c=new Client({name:'blender-test',version:'1'})
await c.connect(new StdioClientTransport({command:process.execPath,args:['server.mjs','--project',process.argv[2],'--engine','blender','--offline']}))
try {
  const {models}=JSON.parse((await c.callTool({name:'search_models',arguments:{}})).content[0].text)
  for(const {id} of models){
    const r=await c.callTool({name:'import_model',arguments:{id}})
    if(r.isError) throw Error(r.content[0].text)
  }
} finally {await c.close()}
""")
    try:
        paths = list(bigbug_assets.models())
        assert len(paths) >= 7
        for path in paths:
            before = len(bpy.data.meshes)
            assert bpy.ops.bigbug.import_glb(filename=path.name) == {'FINISHED'}
            assert len(bpy.data.meshes) > before
        print(f"Blender {bpy.app.version_string} imported {len(paths)} staged GLBs")
    finally:
        bigbug_assets.unregister()
