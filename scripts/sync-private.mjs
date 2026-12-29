import {createClient} from '@supabase/supabase-js'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
const {url}=JSON.parse(fs.readFileSync('assets/supabase.json'))
const key=process.env.SUPABASE_SECRET_KEY
if(!key||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||url!==process.env.SUPABASE_URL)
  throw Error('Set SUPABASE_SECRET_KEY and a SUPABASE_URL matching assets/supabase.json in the editor environment.')
const storage=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}).storage
const name='bigbug-private'
const {data:bucket,error}=await storage.getBucket(name)
if(error||bucket.public!==false)throw Error('Create the private bucket with scripts/storage.sql first.')
const files=JSON.parse(fs.readFileSync('assets/downloads.json'))
const restore=process.argv.includes('--restore')
let count=0
for(const [file,hashes] of Object.entries(files)){
  if(!/^(models|templates|connect)\/[a-z0-9-]+\.(zip|glb)$/.test(file))throw Error('Invalid download key')
  const path='.private/'+file
  if(restore&&fs.existsSync(path))continue
  const bytes=restore?null:fs.readFileSync(path),parts=[]
  if(!restore&&Math.ceil(bytes.length/40000000)!==hashes.length)throw Error('Rebuild before syncing '+file)
  for(const [i,hash] of hashes.entries()){
    if(!/^[0-9a-f]{64}$/.test(hash))throw Error('Invalid object ID')
    const object='files/'+hash
    let piece
    if(restore){
      const {data,error}=await storage.from(name).download(object)
      if(error)throw Error('Could not restore '+file)
      piece=Buffer.from(await data.arrayBuffer())
      parts.push(piece)
    }else piece=bytes.subarray(i*40000000,(i+1)*40000000)
    if(createHash('sha256').update(piece).digest('hex')!==hash)throw Error('Check file contents and rebuild '+file)
    if(!restore){
      const {error}=await storage.from(name).upload(object,piece,{contentType:'application/octet-stream',upsert:false})
      if(error&&error.error!=='Duplicate'&&error.statusCode!=='409')throw Error('Upload failed for '+file+': '+error.message)
    }
  }
  if(restore){
    fs.mkdirSync(path.slice(0,path.lastIndexOf('/')),{recursive:true})
    fs.writeFileSync(path,Buffer.concat(parts),{flag:'wx'})
  }
  count++
}
console.log((restore?'Restored ':'Synced ')+count+' private files.')
