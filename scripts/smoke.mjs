import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1320,height:950}})
page.setDefaultTimeout(7000)
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
await page.route('https://**',r=>r.abort())
const go=name=>page.goto('http://127.0.0.1:8109/'+name+'.html')
// Guests cannot retrieve originals, even by URL. Exercise the actual guest path first.
for(const path of ['assets/models/pine.glb','assets/models/woodland-animals.zip','.private/models/pine.glb','scripts/dashboard/index.html']){
 const response=await page.request.get('http://127.0.0.1:8109/'+path)
 assert.equal(response.status(),404,path)
}
await go('models')
await page.click('.wild a[data-asset]')
await page.waitForURL(url=>url.pathname==='/login.html'&&url.searchParams.get('asset')==='models/woodland-animals.zip')
await page.waitForSelector('.google')
await go('index')
await page.click('.island')
await page.waitForFunction(()=>document.querySelector('.stage span').textContent.includes('Sign in'))
await page.click('.close')
// Keep the actual Supabase client, substitute only the remote network and session.
await page.route('**/assets/supabase.json',route=>route.fulfill({json:{url:'https://localtest.supabase.co',publishableKey:'sb_publishable_test'}}))
await page.addInitScript(()=>{
 localStorage.setItem('sb-localtest-auth-token',JSON.stringify({
  access_token:'test.token.value',refresh_token:'fixture',expires_at:Math.floor(Date.now()/1000)+3600,
  user:{id:'fixture',email:'member@example.org'}
 }))
})
const chunks=new Map()
for(const [key,hashes] of Object.entries(JSON.parse(fs.readFileSync('assets/downloads.json')))){
 const bytes=fs.readFileSync('.private/'+key)
 hashes.forEach((hash,index)=>chunks.set(hash,bytes.subarray(index*40000000,(index+1)*40000000)))
}
await page.route('https://localtest.supabase.co/storage/v1/object/**',route=>{
 const req=route.request()
 const data=chunks.get(req.url().split('/').pop())
 if(!data||req.headers().authorization!=='Bearer test.token.value')return route.fulfill({status:403})
 return route.fulfill({body:data,contentType:'application/octet-stream',headers:{'access-control-allow-origin':'*'}})
})
await go('connect')
await page.fill('#serverpath','/Users/Developer/My Tools')
await page.fill('#projectpath','/Users/Developer/My Game')
for(const engine of ['unity','godot','blender','unreal','browse']){
 await page.click('[data-choice="'+engine+'"]')
 for(const client of ['claude','codex','desktop','chatgpt']){
  await page.click('[data-choice="'+client+'"]')
  if(client==='chatgpt')await page.fill('#tunnel','tunnel_test')
  const config=await page.locator('#config').textContent()
  assert.ok(config.includes('/Users/Developer/My Tools/server.mjs'))
  assert.equal(config.includes('--project'),engine!=='browse')
  assert.equal(config.includes('--engine'),engine!=='browse')
  if(engine!=='browse'){
   assert.ok(config.includes('"'+engine+'"'))
   const link=page.locator('[data-engine="'+engine+'"] a[data-asset]')
   assert.ok(await link.isVisible())
   assert.equal(await link.getAttribute('href'),'login.html?asset=connect/bigbug-'+engine+'.zip')
  }
  if(client==='desktop')assert.ok(JSON.parse(config).mcpServers.bigbug)
  assert.equal(await page.locator('#config + button').isEnabled(),true)
 }
}
await page.screenshot({path:'/tmp/bbconnect.png'})
await page.fill('#serverpath','/bad/"path')
assert.equal(await page.locator('#config + button').isDisabled(),true)
await go('index')
await page.waitForSelector('#studies article')
await page.screenshot({path:'/tmp/bbhome.png'})
await page.click('.island')
await page.waitForFunction(()=>document.querySelector('.stage span').textContent==='')
await page.click('.close')
await go('models')
await page.locator('.wild').screenshot({path:'/tmp/bbpack.png'})
const packDownload=page.waitForEvent('download')
await page.click('.wild a[data-asset]')
assert.equal((await packDownload).suggestedFilename(),'woodland-animals.zip')
await page.click('.wild a:not([data-asset])')
await page.waitForFunction(()=>document.querySelector('#library select').value==='Animals')
assert.equal(await page.locator('.prop:visible').count(),6)
await page.selectOption('#library select','')
await page.fill('input','lantern')
assert.equal(await page.locator('.prop:visible').count(),1)
await page.fill('input','')
for(const btn of await page.locator('.prop button').all()){
 await btn.click()
 await page.waitForFunction(()=>document.querySelector('.stage span').textContent==='')
 if(await page.locator('#motion').isVisible()){
  assert.ok(await page.locator('#motion option').count()>0)
  for(const clip of await page.locator('#motion option').allTextContents()){
   await page.selectOption('#motion select',clip)
   await page.click('#motion button')
   assert.equal(await page.locator('#motion button').textContent(),'Play')
  }
  if(await btn.getAttribute('data-model')==='fox'){
   await page.locator('dialog').screenshot({path:'/tmp/bbfox.png'})
  }
 }
 await page.click('.reset')
 const downloaded=page.waitForEvent('download')
 await page.click('.spec a:first-of-type')
 const glb=await downloaded
 assert.ok(glb.suggestedFilename().endsWith('.glb'))
 assert.equal(await glb.failure(),null)
 await page.click('.close')
}
await go('mechanics')
await page.waitForSelector('#studies button')
const btns=await page.locator('#studies button').all()
const studies=JSON.parse(fs.readFileSync('assets/mechanics.json'))
assert.equal(btns.length,studies.length)
for(const btn of btns){await btn.click();assert.equal(await btn.textContent(),'Reset example')}
await page.locator('#studies article a:last-child').first().click()
await page.waitForSelector('#challenge article h2')
assert.equal(await page.locator('select').inputValue(),studies[0].id)
for(const option of await page.locator('option').all()){
 await page.selectOption('select',await option.getAttribute('value'))
 await page.click('.filters button')
}
const brief=await page.locator('article').innerText()
await page.reload()
await page.waitForSelector('article h2')
assert.equal(brief,await page.locator('article').innerText())
// Use a rolling fixture so a stale checked-in snapshot cannot break browser tests.
await page.route('**/assets/trends.json',async route=>{
 const row=n=>['Game '+n,'https://example.org/'+n,'https://example.org/'+n+'.png']
 const history={}
 for(let i=0;i<7;i++){
  const entries=Array.from({length:100},(_,j)=>row(i+j))
  history[new Date(Date.now()-i*86400000).toISOString().slice(0,10)]={
    android:entries,ios:entries,steam:entries,
    web:entries.map((r,index)=>[...r,'',index+1]).filter(r=>r[4]!==74)
  }
 }
 await route.fulfill({json:history})
})
await go('trends')
await page.waitForSelector('li')
const rank=()=>page.locator('li b').first().textContent()
const nextPage=()=>page.click('[aria-label="Next page"]')
const date='[aria-label="Chart date"]'
assert.equal(await page.locator(date+' option').count(),8)
assert.match(await page.locator('li').first().innerText(),/New/)
for(const tab of await page.locator('.tabs button').all()){
 await tab.click()
 assert.equal(await rank(),'1')
 assert.equal(await page.locator('li').count(),10)
 await nextPage()
 assert.equal(await rank(),'11')
}
await page.selectOption('[aria-label="Games per page"]','20')
assert.equal(await page.locator('li').count(),20)
for(let i=0;i<4;i++)await nextPage()
assert.equal(await rank(),'82')
assert.equal(await page.locator('li b').last().textContent(),'100')
assert.equal(await page.locator('[aria-label="Next page"]').isDisabled(),true)
await page.click('[aria-label="Previous page"]')
assert.equal(await rank(),'61')
await page.click('[data-tab=android]')
await nextPage()
await page.selectOption(date,'week')
assert.equal(await rank(),'1')
assert.match(await page.locator('li').first().innerText(),/679 pts/)
const csv=page.waitForEvent('download')
await page.click('.export')
assert.equal(fs.readFileSync(await (await csv).path(),'utf8').split('\n').length,701)
await page.unroute('**/assets/trends.json')
await page.setViewportSize({width:390,height:820})
await go('index')
await page.click('.menu')
await page.waitForSelector('nav.open')
await page.keyboard.press('Escape')
assert.equal(await page.locator('nav').isVisible(),false)
await page.click('.menu')
await page.click('nav a[href="templates.html"]')
await page.waitForURL('**/templates.html')
if(await page.locator('[data-preview]').count()){
 await page.click('.next')
 await page.waitForFunction(()=>document.querySelector('.kits').scrollLeft>760)
 await page.click('.drift')
 await page.waitForSelector('#drift[open]')
 await page.click('#drift form button')
}
for(const width of [320,390,768,851,1024,1150]){
 await page.setViewportSize({width,height:900})
 for(const name of ['index','mechanics','ideas','models','templates','trends','studio','connect','apps/heartly']){
  await go(name)
  await page.waitForTimeout(100)
  if(width===390&&name==='index')await page.screenshot({path:'/tmp/bbmobile.png'})
  if(await page.evaluate(()=>document.body.scrollWidth>innerWidth))errors.push(name+' overflow '+width)
 }
}
assert.deepEqual(errors,[])
console.log('Browser checks passed')
}finally{await browser.close()}
