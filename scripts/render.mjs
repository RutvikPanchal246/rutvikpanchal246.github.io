import {chromium} from 'playwright'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage()
  await page.goto('http://127.0.0.1:8109/mechanics.html')
  for (const {id,animations} of JSON.parse(fs.readFileSync('assets/models/catalog.json'))){
    if(process.argv[2]==='animals'?!animations:process.argv[2]&&process.argv[2]!==id)continue
    const bytes=fs.readFileSync('.private/models/'+id+'.glb').toString('base64')
    const image=await page.evaluate(async ({id,bytes})=>{
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=id==='scene'?1300:520
      document.body.replaceChildren(canvas)
      canvas.style='max-width:none;width:'+canvas.width+'px;height:'+canvas.height+'px'
      const viewer=await (await import('/assets/viewer.js')).show(canvas,id,"data:model/gltf-binary;base64,"+bytes)
      const url=canvas.toDataURL('image/webp',.94)
      viewer.dispose()
      return url.split(',')[1]
    },{id,bytes})
    fs.writeFileSync('assets/models/'+id+'.webp',Buffer.from(image,'base64'))
  }
}finally{await browser.close()}
