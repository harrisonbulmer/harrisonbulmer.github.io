import { progressSchema, type Progress } from './schema';
const KEY = 'idleon-compass-progress-v1';
function database():Promise<IDBDatabase> {
 return new Promise((resolve,reject) => {
  if(!('indexedDB' in globalThis)) { reject(new Error('IndexedDB unavailable')); return; }
  const request = indexedDB.open('idleon-compass',1);
  request.onupgradeneeded = () => { request.result.createObjectStore('state'); };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
  request.onblocked = () => reject(new Error('Database blocked'));
 });
}
export async function loadProgress(key=KEY):Promise<Progress|null> {
 try {
  const db = await database();
  const value = await new Promise<unknown>((resolve,reject) => {
   const tx = db.transaction('state','readonly');
   const req = tx.objectStore('state').get(key);
   req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  }); db.close();
  if(value !== undefined) return progressSchema.parse(value);
 } catch { /* try local fallback */ }
 try { const raw = localStorage.getItem(key); return raw ? progressSchema.parse(JSON.parse(raw)) : null; } catch { return null; }
}
let queue:Promise<void> = Promise.resolve();
export function saveProgress(value:Progress,key=KEY):Promise<void> {
 const copy = structuredClone(value);
 const task = queue.then(async () => {
  try {
   const db = await database();
   await new Promise<void>((resolve,reject) => {
    const tx = db.transaction('state','readwrite');
    tx.objectStore('state').put(copy,key);
    tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
   }); db.close();
   try { localStorage.removeItem(key); } catch { /* unavailable */ }
  } catch { localStorage.setItem(key,JSON.stringify(copy)); }
 });
 queue = task.catch(() => {});
 return task;
}
export function download(name:string,content:string,type:string) {
 const url = URL.createObjectURL(new Blob([content],{type}));
 const a = document.createElement('a'); a.href=url; a.download=name; a.click();
 setTimeout(() => URL.revokeObjectURL(url),1000);
}
export function characterCSV(p:Progress) {
 const keys = ['name','className','world','map','combat','skills','preset','notes','statValues','cardLoadouts','equipment','talentPresets'] as const;
 const cell = (v:unknown) => '"' + String(typeof v === 'object' ? JSON.stringify(v) : v ?? '').replaceAll('"','""') + '"';
 return [keys.join(','),...p.characters.map(c => keys.map(k => cell(c[k])).join(','))].join('\n');
}
