const hosted=!!document.querySelector('meta[name="s7x-hosted"]')&&location.protocol==='https:';
const pendKey='s7x.sync.pending.24';
let pending=[],inFlight=false,cloudState='等待同步',syncTimer,offlineReady=false,revision=0;
function showOffline(){
 const tag=$('offlineInfo');if(!tag)return;
 tag.textContent=hosted?(offlineReady?'离线缓存已就绪。':'离线缓存尚未就绪。')+' 已保存的曲线联网后同步，草稿仅在本机保留。':'当前为独立版，曲线仅保存在本机。'
}
function queued(){
 try{const a=JSON.parse(localStorage.getItem(pendKey)||'[]');if(Array.isArray(a))return a}catch{}
 return pending
}
function saveQueue(next){
 pending=next;
 try{localStorage.setItem(pendKey,JSON.stringify(next))}catch{$('storageWarn').hidden=false}
}
function queueChanges(old,next){
 if(!hosted)return;
 const src=new Map(old.map(r=>[r.id,r])),dest=new Set(next.map(r=>r.id)),changes=[];
 for(const r of next){
  const prev=src.get(r.id);
  if(!prev||prev.name!==r.name)changes.push({key:uid(),type:prev?'rename':'save',rec:r})
 }
 for(const r of old)if(!dest.has(r.id))changes.push({key:uid(),type:'delete',id:r.id});
 if(changes.length){revision++;saveQueue([...queued(),...changes]);scheduleSync(100)}
}
function scheduleSync(wait=0){if(hosted){clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,wait)}}
function updateStatus(text){
 cloudState=text;
 if($('syncStatus')){$('syncStatus').textContent=text;$('syncNow').disabled=inFlight}
}
function openSync(){
 if(!hosted)return;
 $('syncBar').hidden=false;$('syncNow').onclick=()=>scheduleSync();updateStatus(cloudState);
 if(!inFlight)scheduleSync()
}
async function syncNow(){
 if(!hosted||inFlight)return;
 inFlight=true;updateStatus('正在同步…');
 const start=revision;let again=false;
 try{
  const batch=queued().slice(0,50);
  const result=await fetch('/api/curves',{method:'POST',credentials:'same-origin',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json','X-S7X':'1'},body:JSON.stringify(batch),signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(12000):undefined});
  if(!result.ok)throw Error();
  const remote=await result.json();
  if(!Array.isArray(remote)||!remote.every(recordValid))throw Error();
  const ack=new Set(batch.map(o=>o.key)),remaining=queued().filter(o=>!ack.has(o.key));
  saveQueue(remaining);
  if(remaining.length||start!==revision){again=true;return}
  if(JSON.stringify(remote)!==JSON.stringify(records)){
   records=remote;
   try{localStorage.setItem(libraryKey,JSON.stringify(records))}catch{$('storageWarn').hidden=false}
   if(!reference())refId=null;
   refresh(false);
   if($('search')){$('search').oninput();$('export').disabled=!records.length}
  }
  updateStatus('已同步 · '+remote.length+' 条曲线')
 }catch{updateStatus('暂未同步 · 本机保留，联网后重试')}
 finally{inFlight=false;updateStatus(cloudState);if(again||start!==revision)scheduleSync(80)}
}
function initCloud(){
 if(!hosted)return;
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{offlineReady=true;showOffline()}).catch(()=>showOffline());
 scheduleSync();
 window.addEventListener('online',()=>scheduleSync());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleSync()});
 setInterval(()=>{if(!document.hidden&&!inFlight)scheduleSync()},60000)
}
