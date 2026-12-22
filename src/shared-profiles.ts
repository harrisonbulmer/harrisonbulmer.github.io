import { progressSchema, type Entry, type Progress } from './schema';
import { importToolbox } from './toolbox-import';

export const sharedNames = ['Hansen2002','Dlorrah','Windmillery'] as const;
export type SharedName = typeof sharedNames[number];
const preferredKey='compass.sharedAccount';
export function preferredAccount():SharedName|'' {
 try {return sharedNames.find(n=>n===localStorage.getItem(preferredKey))||'';}catch{return '';}
}
export function rememberAccount(name:SharedName|'') {try{localStorage.setItem(preferredKey,name);}catch{/* storage unavailable */}}
export const sharedEndpoint = (import.meta.env.VITE_SHARED_PROFILES_URL || 'https://idleon-compass-shared-profiles.idleon-compass.workers.dev').replace(/\/$/, '');
const accessKey=(name:SharedName)=>'compass.accountAccess.'+name;
export function accountAccess(name:SharedName):string {
 try{return localStorage.getItem(accessKey(name))||'';}catch{return '';}
}
export async function acceptInvitation():Promise<{name?:SharedName;message:string}|null> {
 const params=new URLSearchParams(location.hash.slice(1));
 const token=params.get('invite');if(!token)return null;
 params.delete('invite');history.replaceState(null,'',location.pathname+location.search+(params.size?'#'+params:''));
 const name=sharedNames.find(n=>token.split('.')[1]===n);
 if(!name||token.length>150)return {message:'Invalid invitation.'};
 try {
  const response=await fetch(`${sharedEndpoint}/profiles/${name}/authorize`,{method:'POST',credentials:'omit',headers:{Authorization:`Bearer ${token}`}});
  if(!response.ok)return {message:'Invitation was rejected. Ask for a new link.'};
  localStorage.setItem(accessKey(name),token);rememberAccount(name);
  return {name,message:`Publishing enabled for ${name} on this browser.`};
 }catch{return {message:'Could not verify the invitation. Open the link again when online.'};}
}
export function sharedSnapshot(source: unknown, entries: Entry[]): Progress {
 const empty = progressSchema.parse({ version:1, characters:[], levels:{}, milestones:{}, checks:{}, notes:'' });
 const p = importToolbox(source, empty, entries).progress;
 return publicProgress(p);
}
export function publicProgress(p:Progress):Progress {
 const result=progressSchema.safeParse({ ...p, notes:'', planner:undefined,
  characters:p.characters.map(c=>({...c,notes:'',preset:''})),
  systems:p.systems?{...p.systems,constructionNotes:''}:undefined });
 if(!result.success)throw new Error('This workspace contains invalid data at '+(result.error.issues[0]?.path.join('.')||'the profile')+'. Re-import your Toolbox JSON and try again.');
 return result.data;
}
export function matchesAccount(name:SharedName,p:Progress):boolean {
 return p.characters[0]?.name.trim().toLowerCase()===name.toLowerCase();
}
export async function loadShared(name: SharedName): Promise<Progress> {
 if (!sharedEndpoint) throw new Error('Cloud sharing is not configured yet.');
 const response = await fetch(`${sharedEndpoint}/profiles/${name}`, {cache:'no-store',credentials:'omit'});
 if (!response.ok) throw new Error(response.status===404?'No snapshot has been published yet.':'Could not load shared data.');
 return progressSchema.parse((await response.json()).progress);
}
export async function publishShared(source: unknown, entries: Entry[], name: SharedName) {
 await publishProgress(name,sharedSnapshot(source, entries));
}
export async function publishProgress(name:SharedName, progress:Progress) {
 if(!matchesAccount(name,progress))throw new Error('The first character must match the selected account.');
 const token=accountAccess(name);
 if(!token)throw new Error('Open the private invitation for this account first.');
 const response = await fetch(`${sharedEndpoint}/profiles/${name}`, { method:'PUT', credentials:'omit',
  headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`}, body:JSON.stringify({progress:publicProgress(progress)}) });
 if (!response.ok) throw new Error(response.status===429?'Too many uploads. Try again shortly.':'Could not publish shared data.');
}
