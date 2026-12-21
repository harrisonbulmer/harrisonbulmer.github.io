import { progressSchema, type Entry, type Progress } from './schema';
import { readEnvelope, record } from './import/values';
import { importToolbox } from './toolbox-import';

export const sharedNames = ['Hansen2002','Dlorrah','Windmillery'] as const;
export type SharedName = typeof sharedNames[number];
export const sharedEndpoint = (import.meta.env.VITE_SHARED_PROFILES_URL || 'https://idleon-compass-shared-profiles.idleon-compass.workers.dev').replace(/\/$/, '');
export function sharedName(source: unknown): SharedName | undefined {
 const first = readEnvelope(source).names[0];
 const name = typeof first === 'string' ? first : record(first).name;
 return sharedNames.find(n => n.toLowerCase() === String(name || '').trim().toLowerCase());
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
export async function loadShared(name: SharedName): Promise<Progress> {
 if (!sharedEndpoint) throw new Error('Cloud sharing is not configured yet.');
 const response = await fetch(`${sharedEndpoint}/profiles/${name}`, {cache:'no-store',credentials:'omit'});
 if (!response.ok) throw new Error(response.status===404?'No snapshot has been published yet.':'Could not load shared data.');
 return progressSchema.parse((await response.json()).progress);
}
export async function publishShared(source: unknown, entries: Entry[], token: string) {
 const name = sharedName(source);
 if (!sharedEndpoint || !name || !token) throw new Error('Sharing requires a configured service and publish key.');
 const progress = sharedSnapshot(source, entries);
 if (progress.characters[0]?.name.toLowerCase() !== name.toLowerCase()) throw new Error('The first character name could not be verified.');
 await publishProgress(name,progress,token);
}
export async function publishProgress(name:SharedName, progress:Progress, token:string) {
 if (!token.trim()) throw new Error('Enter the publish key first.');
 if (progress.characters[0]?.name.toLowerCase() !== name.toLowerCase()) throw new Error('The first character must match this profile.');
 const response = await fetch(`${sharedEndpoint}/profiles/${name}`, { method:'PUT', credentials:'omit',
  headers:{'Content-Type':'application/json',Authorization:`Bearer ${token.trim()}`}, body:JSON.stringify({progress:publicProgress(progress)}) });
 if (!response.ok) throw new Error(response.status===401?'Publish key was rejected.':'Could not publish shared data.');
}
