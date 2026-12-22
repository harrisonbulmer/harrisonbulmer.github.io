import { progressSchema } from '../src/schema';

interface KV { get(key:string):Promise<string|null>; put(key:string,value:string):Promise<void> }
interface Env { PROFILES:KV; PUBLISH_TOKEN:string; UPLOAD_LIMITER?:{limit(input:{key:string}):Promise<{success:boolean}>}; ALLOWED_ORIGINS:string }
const names = ['Hansen2002','Dlorrah','Windmillery'];
const json = (data:unknown,status:number,headers:Record<string,string>) => new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json','Cache-Control':'no-store'}});
async function validInvite(token:string|undefined,name:string,secret:string) {
 if(!token||!secret)return false;
 const parts=token.split('.');
 if(parts.length!==4||parts[0]!=='v1'||parts[1]!==name||!/^[A-Za-z0-9_-]{22}$/.test(parts[2])||!/^[A-Za-z0-9_-]{43}$/.test(parts[3]))return false;
 try {
  const signature=Uint8Array.from(atob(parts[3].replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  return await crypto.subtle.verify('HMAC',key,signature,new TextEncoder().encode(parts.slice(0,3).join('.')));
 }catch{return false;}
}
export default {
 async fetch(request:Request,env:Env):Promise<Response> {
  const origin=request.headers.get('Origin');
  const allowed=(env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim());
  const headers:Record<string,string>={'Vary':'Origin'};
  if(origin&&!allowed.includes(origin))return json({error:'Origin not allowed'},403,headers);
  if(origin)headers['Access-Control-Allow-Origin']=origin;
  headers['Access-Control-Allow-Methods']='GET, POST, PUT, OPTIONS';
  headers['Access-Control-Allow-Headers']='Content-Type, Authorization';
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(new URL(request.url).pathname==='/' && request.method==='GET')return json({service:'Idleon Compass shared profiles',message:'Open https://harrisonbulmer.github.io/ to import and view profiles.'},200,headers);
  const match=new URL(request.url).pathname.match(/^\/profiles\/([^/]+)(\/authorize)?$/);
  const name=names.find(n=>n===match?.[1]);
  if(!name)return json({error:'Unknown profile'},404,headers);
  if(request.method==='GET'&&!match?.[2]) {
   const saved=await env.PROFILES.get(name);
   return saved?new Response(saved,{headers:{...headers,'Content-Type':'application/json','Cache-Control':'no-store'}}):json({error:'No snapshot'},404,headers);
  }
  if(!(request.method==='PUT'&&!match?.[2])&&!(request.method==='POST'&&match?.[2]))return json({error:'Method not allowed'},405,headers);
  if(!origin||!allowed.includes(origin))return json({error:'Website origin required'},403,headers);
  if(env.UPLOAD_LIMITER && !(await env.UPLOAD_LIMITER.limit({key:request.headers.get('CF-Connecting-IP')||'unknown'})).success)return json({error:'Rate limit exceeded'},429,headers);
  const token=request.headers.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
  if(!await validInvite(token,name,env.PUBLISH_TOKEN))return json({error:'Account invitation required'},401,headers);
  if(request.method==='POST')return json({ok:true},200,headers);
  if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return json({error:'JSON required'},415,headers);
  if(Number(request.headers.get('Content-Length')||0)>8_000_000)return json({error:'Snapshot too large'},413,headers);
  try {
   // Bound the body even when Content-Length is absent.
   const reader=request.body?.getReader();if(!reader)return json({error:'Missing body'},400,headers);
   const chunks:Uint8Array[]=[];let size=0;
   while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>8_000_000){await reader.cancel();return json({error:'Snapshot too large'},413,headers);}chunks.push(value);}
   const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
   const input=JSON.parse(new TextDecoder().decode(bytes));
   const p=progressSchema.parse(input.progress);
   if(!p.characters.length||p.characters.length>100)return json({error:'Invalid character count'},400,headers);
   if(p.characters[0].name.trim().toLowerCase()!==name.toLowerCase())return json({error:'First character does not match account'},400,headers);
   const progress={...p,notes:'',planner:undefined,characters:p.characters.map(c=>({...c,notes:'',preset:''})),systems:p.systems?{...p.systems,constructionNotes:''}:undefined};
   await env.PROFILES.put(name,JSON.stringify({progress,updatedAt:new Date().toISOString()}));
   return json({ok:true},200,headers);
  }catch{return json({error:'Invalid snapshot or storage failure'},400,headers);}
 }
};
