import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {unzipSync} from 'fflate'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1260,height:820}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))console.log(m.text().slice(0,250))})
 page.setDefaultTimeout(12000)
 await page.route('https://**',r=>r.abort())
 await page.goto('http://127.0.0.1:8109/models.html?model=fox&target=6592&smooth=100')
 async function ready(){
   await page.waitForFunction(()=>!document.querySelector('#lod').disabled||document.querySelector('#actual').textContent.includes('unavailable'))
   console.log(await page.locator('#actual').textContent())
   assert.match(await page.locator('#actual').textContent(),/Preview/)
 }
 await ready()
 await page.selectOption('#motion select','Walk')
 await page.click('#motion button')
 await page.locator('dialog').screenshot({path:'/tmp/bbsmooth.png'})
 await page.click('#compare')
 await page.locator('dialog').screenshot({path:'/tmp/bbraw.png'})
 await page.click('#compare')
 await page.click('#wire')
 await page.click('[data-ratio=".5"]')
 await ready()
 const download=async selector=>{
   const pending=page.waitForEvent('download')
   await page.click(selector)
   return fs.readFileSync(await (await pending).path())
 }
 assert.equal((await download('.spec a:first-of-type')).toString('ascii',0,4),'glTF')
 const files=unzipSync(await download('#lod'))
 assert.ok(JSON.parse(new TextDecoder().decode(files['levels.json'])).levels.length>=3)
 await page.click('.close')
 await page.setViewportSize({width:375,height:760})
 for(const id of ['pine','scene','deer','bear','rabbit','boar','raccoon','tent','lantern','mushrooms','fire','chest']){
   await page.click('[data-model="'+id+'"]')
   await ready()
   await page.click('[data-ratio="2"]')
   await ready()
   assert.equal(await page.locator('#viewer').evaluate(el=>el.scrollWidth>el.clientWidth),false)
   if(id==='deer')await page.screenshot({path:'/tmp/bbmobileedit.png'})
   await page.click('.close')
 }
 assert.deepEqual(errors,[])
} finally{await browser.close()}
