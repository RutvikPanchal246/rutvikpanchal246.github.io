import {optimize,lodPack} from './optimizer.mjs'
let original
self.onmessage=async({data:{source,seq,target,smooth,id,pack}})=>{
  if(source){original=new Uint8Array(source);return}
  try{
    const result=pack?await lodPack(original,id,target,smooth):await optimize(original,target,smooth)
    self.postMessage({seq,pack,bytes:result.bytes,levels:result.levels,triangles:result.triangles})
  }catch(e){
    self.postMessage({seq,pack,error:e.message})
  }
}
