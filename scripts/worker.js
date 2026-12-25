const key = 'milion-cats-'+release
const entries=Object.entries(files)
async function tell(done,error=false,reason=''){
 for(const client of await self.clients.matchAll({includeUncontrolled:true}))client.postMessage({done,total:entries.length,error,release,reason})
}
async function check(cache,path,hash,install,staging){
 const cached=await cache.match(path)
 for(const source of install?[cached,await staging?.match(path),'network']:[cached]){
 if(!source)continue
 const remote=source==='network'
 const res=remote?await fetch(path,{cache:'no-store',credentials:'omit'}):source
 if(!res.ok)continue
 const bytes=await res.arrayBuffer()
 const sum=await crypto.subtle.digest('SHA-256',bytes)
 if([...new Uint8Array(sum)].map(b=>b.toString(16).padStart(2,'0')).join('')!==hash)continue
 if(source!==cached){
 const headers=new Headers(res.headers)
 for(const header of ['content-length','content-encoding','transfer-encoding'])headers.delete(header)
 await cache.put(path,new Response(bytes,{headers}))
 }
 return
 }
 throw Error(path)
}
async function verify(install,stage=false){
 let done=0
 try{
 const cache=await caches.open(stage?key+"-partial":key)
 const staging=install&&!stage?await caches.open(key+"-partial"):null
 for(const [path,hash] of entries){
 await check(cache,path,hash,install,staging)
 done++
 if(install && done<entries.length)await tell(done)
 }
 if(!install)await tell(done)
 }catch(e){await tell(done,true,String(e));if(install)throw e}
}
self.addEventListener('install',e=>e.waitUntil(verify(true,true).then(()=>verify(true))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim()
 await verify(false)
 for(const name of await caches.keys())if(name.startsWith('milion-cats-')&&name!==key)await caches.delete(name)
})()))
self.addEventListener('message',e=>{
 if(e.data==='verify')e.waitUntil(verify(false))
 if(e.data==='repair')e.waitUntil(verify(true).then(()=>verify(false)))
})
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 const path=url.pathname==='/'?'/index.html':url.pathname
 if(url.origin!==location.origin||!Object.hasOwn(files,path)){e.respondWith(Response.error());return}
 e.respondWith(caches.open(key).then(async cache=>(await cache.match(path))||Response.error()))
})
