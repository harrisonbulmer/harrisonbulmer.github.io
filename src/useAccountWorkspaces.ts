import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { progressSchema, type Progress } from './schema';
import { loadProgress, saveProgress } from './storage';
import { loadShared, matchesAccount, preferredAccount, publishProgress, rememberAccount, type SharedName } from './shared-profiles';

const key=(name:SharedName)=>'idleon-compass-account-'+name;
const dirtyKey=(name:SharedName)=>key(name)+'-dirty';
function isDirty(name:SharedName){try{return localStorage.getItem(dirtyKey(name))==='1';}catch{return false;}}
function markDirty(name:SharedName,dirty:boolean){try{localStorage.setItem(dirtyKey(name),dirty?'1':'0');}catch{/* storage unavailable */}}
const empty=()=>progressSchema.parse({version:1,characters:[],levels:{},milestones:{},checks:{},notes:''});
type Workspace={name:SharedName;progress:Progress;dirty:boolean;loading:boolean};

export function useAccountWorkspaces(legacy:Progress,ready:boolean) {
 const [workspace,setWorkspace]=useState<Workspace|null>(null);
 const [status,setStatus]=useState('');
 const request=useRef(0), current=useRef(workspace), started=useRef(false);
 current.current=workspace;
 async function select(name:SharedName) {
  const id=++request.current;
  rememberAccount(name);setStatus('');
  setWorkspace({name,progress:empty(),dirty:false,loading:true});
  const cached=await loadProgress(key(name));
  let p:Progress|null=cached&&matchesAccount(name,cached)?cached:null;
  let dirty=!!p&&isDirty(name), notice='';
  if(!dirty) {
   try {
    const remote=await loadShared(name);
    if(matchesAccount(name,remote))p=remote;
    else notice='Cloud snapshot belongs to a different account. Import the correct JSON to replace it.';
   } catch(e) {if(!(e instanceof Error&&e.message.includes('No snapshot')))notice='Cloud unavailable. Showing the local copy if available.';}
  }
  if(!p&&matchesAccount(name,legacy)){p=legacy;dirty=true;notice='Recovered matching local workspace. Save to cloud to share it.';}
  if(id!==request.current)return;
  setWorkspace({name,progress:p||empty(),dirty,loading:false});setStatus(notice);
 }
 useEffect(()=>{if(ready&&!started.current){started.current=true;const name=preferredAccount();if(name)void select(name);}},[ready]);
 useEffect(()=>{
  if(!workspace||workspace.loading)return;
  markDirty(workspace.name,workspace.dirty);
  void saveProgress(workspace.progress,key(workspace.name)).catch(()=>setStatus('Local save failed. Export a backup.'));
 },[workspace]);
 const update:Dispatch<SetStateAction<Progress>>=action=>setWorkspace(w=>{
  if(!w||w.loading)return w;
  const p=typeof action==='function'?action(w.progress):action;
  return {...w,progress:p,dirty:true};
 });
 async function saveCloud(snapshot?:Progress) {
  const w=current.current;if(!w||w.loading)return false;
  setStatus('Saving to Cloudflare…');
  try {
   const p=snapshot||w.progress;
   await publishProgress(w.name,p);
   // Preserve edits made while the upload was in flight.
   if(current.current?.name===w.name&&current.current.progress===p){markDirty(w.name,false);setWorkspace(x=>x&&x.name===w.name&&x.progress===p?{...x,dirty:false}:x);setStatus('Saved to Cloudflare.');}
   else setStatus('Earlier changes saved. Save again to upload newer edits.');
   return true;
  }catch(e){setStatus(e instanceof Error?e.message:'Cloud save failed.');return false;}
 }
 return {workspace,select,update,saveCloud,status,setStatus};
}
