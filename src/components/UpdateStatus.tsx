import { useEffect, useRef, useState } from 'react';

export function UpdateStatus(){
 const registration=useRef<ServiceWorkerRegistration|null>(null);
 const [ready,setReady]=useState(false);
 const [status,setStatus]=useState('');
 useEffect(()=>{
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const worker=navigator.serviceWorker;
  let mounted=true;
  let hadController=!!worker.controller;
  const cacheArt=()=>worker.controller?.postMessage({type:'CACHE_ART'});
  const changed=()=>{
   if (hadController && mounted) setReady(true);
   hadController=true;
   cacheArt();
  };
  const check=()=>{if(document.visibilityState==='visible') void registration.current?.update().catch(()=>{});};
  worker.addEventListener('controllerchange',changed);
  document.addEventListener('visibilitychange',check);
  void worker.register(new URL('./sw.js',document.baseURI),{updateViaCache:'none'}).then(async reg=>{
   if(!mounted)return;
   registration.current=reg;
   await reg.update().catch(()=>{});
   await worker.ready;
   if(mounted)cacheArt();
  }).catch(()=>{if(mounted)setStatus('Offline setup unavailable');});
  return()=>{mounted=false;worker.removeEventListener('controllerchange',changed);document.removeEventListener('visibilitychange',check);};
 },[]);
 const checkNow=async()=>{
  if(!registration.current){setStatus('Offline setup unavailable');return;}
  setStatus('Checking…');
  try{await registration.current.update();setStatus('Update check complete');}catch{setStatus('Could not check for updates');}
 };
 return <span className="updatestatus"><small>Build {__BUILD_ID__}</small>
  {ready?<button className="textbutton" onClick={()=>location.reload()}>Reload updated app</button>:import.meta.env.PROD&&<button className="textbutton" onClick={()=>void checkNow()}>Check for updates</button>}
  {status&&<small role="status">{status}</small>}
 </span>;
}
