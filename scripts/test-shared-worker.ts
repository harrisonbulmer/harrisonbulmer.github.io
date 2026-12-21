import assert from 'node:assert/strict';
import worker from '../relay/worker';

const store=new Map<string,string>();
const env={PROFILES:{get:async(k:string)=>store.get(k)??null,put:async(k:string,v:string)=>{store.set(k,v);}},PUBLISH_TOKEN:'test-secret',ALLOWED_ORIGINS:'https://example.com'};
const progress={version:1,characters:[{id:'1',name:'Hansen2002',className:'Beginner',world:1,map:'',combat:1,skills:{},preset:'private',notes:'private'}],levels:{},milestones:{},checks:{},notes:'private'};
const url='https://worker.example/profiles/Hansen2002';
const put=(token:string,body:unknown)=>worker.fetch(new Request(url,{method:'PUT',headers:{Origin:'https://example.com',Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({progress:body})}),env);
assert.equal((await put('wrong',progress)).status,401);
assert.equal((await put('test-secret',{...progress,characters:[]})).status,400);
assert.equal((await put('test-secret',progress)).status,200);
const response=await worker.fetch(new Request(url,{headers:{Origin:'https://example.com'}}),env);
const saved=await response.json() as {progress:typeof progress};
assert.equal(saved.progress.notes,'');assert.equal(saved.progress.characters[0].notes,'');
assert.equal((await worker.fetch(new Request(url,{headers:{Origin:'https://other.example'}}),env)).status,403);
