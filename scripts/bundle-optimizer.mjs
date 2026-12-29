import {build} from 'esbuild'
import fs from 'node:fs'
const licenses=['meshoptimizer/LICENSE.md','fflate/LICENSE','@gltf-transform/core/LICENSE.md','property-graph/LICENSE']
const notice=licenses.map(name=>name+'\n'+fs.readFileSync('node_modules/'+name,'utf8')).join('\n')
await build({entryPoints:['scripts/optimizer.js'],outfile:'assets/optimizer.mjs',external:['node:*'],bundle:true,minify:true,format:'esm',banner:{js:'/*\n'+notice+'\n*/'}})
