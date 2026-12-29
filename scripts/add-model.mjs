// Register a standalone, self-contained, triangle-mesh GLB.
import fs from 'node:fs'
import {inspectModel} from './inspect-model.mjs'
const [id,name,category]=process.argv.slice(2)
if(!/^[a-z][a-z0-9-]{0,63}$/.test(id||'')||!name||!category)throw Error('Usage: npm run add-model -- id "Display name" "Category"')
const folder='.private/models/',catalog='assets/models/catalog.json'
const list=JSON.parse(fs.readFileSync(catalog))
if(list.some(m=>m.id===id))throw Error('ID already registered')
const bytes=fs.readFileSync(folder+id+'.glb')
const metadata=await inspectModel(bytes)
list.push({id,name,category,...metadata,zip:fs.existsSync(folder+id+'.zip')})
fs.writeFileSync(catalog,JSON.stringify(list,null,2)+'\n')
console.log('Registered',name,'with',metadata.triangles,'triangles. Run npm run render --',id)
