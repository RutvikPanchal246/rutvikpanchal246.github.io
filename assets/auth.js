const login=new URL('../login.html',import.meta.url)
const status=document.querySelector('.signin [role=status]')
const google=document.querySelector('.google')
const account=document.querySelector('.account')
const query=new URLSearchParams(location.search)
const pending=query.get('asset')||(query.has('code')&&sessionStorage.getItem('pending-download'))
const valid=key=>/^(models|connect|templates)\/[a-z0-9-]+\.(zip|glb)$/.test(key)
let client
let catalog

async function setup(){
  const config=await fetch(new URL('./supabase.json',import.meta.url)).then(r=>r.json())
  if(!config.url||!config.publishableKey){
    if(status)status.textContent='Sign-in is not configured yet. Downloads are temporarily unavailable.'
    return
  }
  const {createClient}=await import('./supabase.js')
  client=createClient(config.url,config.publishableKey,{auth:{flowType:'pkce'}})
  client.auth.onAuthStateChange((event,session)=>{
    const signed=!!session?.user
    account.textContent=signed?'Account':'Sign in'
    if(!google)return
    google.hidden=signed
    google.disabled=false
    document.querySelector('.logout').hidden=!signed
    const resume=document.querySelector('.resume')
    resume.hidden=!(signed&&pending&&valid(pending))
    if(!resume.hidden){
      resume.textContent='Download '+pending.split('/').pop()
      resume.onclick=()=>download(pending,resume)
    }
    status.textContent=signed?'Signed in as '+session.user.email:
      query.has('error')||query.has('code')?'Sign-in could not be completed. Try again.':''
  })
  if(google){
    google.onclick=async()=>{
      sessionStorage.removeItem('pending-download')
      if(pending&&valid(pending))sessionStorage.setItem('pending-download',pending)
      const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:login.href}})
      if(error)status.textContent='Unable to start sign-in. Please try again.'
    }
    document.querySelector('.logout').onclick=async()=>{
      const {error}=await client.auth.signOut({scope:'local'})
      if(error)status.textContent='Sign-out failed. Please try again.'
      else location.replace(login.href)
    }
  }
}
const ready=setup().catch(()=>{if(status)status.textContent='Sign-in unavailable. Please try again later.'})
export async function signedIn(){
  await ready
  return !!(client&&(await client.auth.getSession()).data.session)
}
export function requestLogin(key){
  const target=new URL(login)
  if(key&&valid(key))target.searchParams.set('asset',key)
  location.assign(target.href)
}
export async function privateFile(key){
  if(!valid(key)||!await signedIn())throw Error('Sign in to download.')
  if(!catalog)catalog=await fetch(new URL('./downloads.json',import.meta.url)).then(r=>r.json())
  if(!catalog[key]?.length)throw Error('This download is unavailable.')
  const parts=[]
  for(const hash of catalog[key]){
    // Supabase checks the session against the bucket policy for every part.
    const {data,error}=await client.storage.from('bigbug-private').download('files/'+hash)
    if(error)throw Error('Download unavailable. Try signing in again.')
    const digest=await crypto.subtle.digest('SHA-256',await data.arrayBuffer())
    if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==hash)
      throw Error('File verification failed. Please retry.')
    parts.push(data)
  }
  return new Blob(parts,{type:key.endsWith('.zip')?'application/zip':'model/gltf-binary'})
}
async function download(key,control){
  if(control.hasAttribute('aria-busy'))return
  control.setAttribute('aria-busy','true')
  try{
    if(!await signedIn())return requestLogin(key)
    const file=await privateFile(key)
    const link=document.createElement('a')
    link.href=URL.createObjectURL(file)
    link.download=key.split('/').pop()
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),60000)
    sessionStorage.removeItem('pending-download')
  }catch(error){
    if(status)status.textContent=error.message
    else window.alert(error.message)
  }finally{control.removeAttribute('aria-busy')}
}
document.addEventListener('click',event=>{
  const link=event.target.closest('a[data-asset]')
  if(!link)return
  event.preventDefault()
  download(link.dataset.asset,link)
})
