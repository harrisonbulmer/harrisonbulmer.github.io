import { progressSchema } from '../src/schema';

interface KV { get(key:string):Promise<string|null>; put(key:string,value:string):Promise<void> }
interface Env { PROFILES:KV; PUBLISH_TOKEN:string; ALLOWED_ORIGINS:string }
const names = ['Hansen2002','Dlorrah','Windmillery'];
const json = (data:unknown,status:number,headers:Record<string,string>) => new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json','Cache-Control':'no-store'}});
async function equalSecret(a:string,b:string) {
 const digest=async(s:string)=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
 const [x,y]=await Promise.all([digest(a),digest(b)]);let diff=0;
 for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0;
}
export default {
 async fetch(request:Request,env:Env):Promise<Response> {
  const origin=request.headers.get('Origin');
  const allowed=(env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim());
  const headers:Record<string,string>={'Vary':'Origin'};
  if(origin&&!allowed.includes(origin))return json({error:'Origin not allowed'},403,headers);
  if(origin)headers['Access-Control-Allow-Origin']=origin;
  headers['Access-Control-Allow-Methods']='GET, PUT, OPTIONS';
  headers['Access-Control-Allow-Headers']='Content-Type, Authorization';
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(new URL(request.url).pathname==='/' && request.method==='GET')return json({service:'Idleon Compass shared profiles',message:'Open https://harrisonbulmer.github.io/ to import and view profiles.'},200,headers);
  const match=new URL(request.url).pathname.match(/^\/profiles\/([^/]+)$/);
  const name=names.find(n=>n===match?.[1]);
  if(!name)return json({error:'Unknown profile'},404,headers);
  if(request.method==='GET') {
   const saved=await env.PROFILES.get(name);
   return saved?new Response(saved,{headers:{...headers,'Content-Type':'application/json','Cache-Control':'no-store'}}):json({error:'No snapshot'},404,headers);
  }
  if(request.method!=='PUT')return json({error:'Method not allowed'},405,headers);
  const token=request.headers.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
  if(!env.PUBLISH_TOKEN||!token||!await equalSecret(token,env.PUBLISH_TOKEN))return json({error:'Unauthorized'},401,headers);
  if(Number(request.headers.get('Content-Length')||0)>8_000_000)return json({error:'Snapshot too large'},413,headers);
  try {
   // Bound the body even when Content-Length is absent.
   const reader=request.body?.getReader();if(!reader)return json({error:'Missing body'},400,headers);
   const chunks:Uint8Array[]=[];let size=0;
   while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>8_000_000){await reader.cancel();return json({error:'Snapshot too large'},413,headers);}chunks.push(value);}
   const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
   const input=JSON.parse(new TextDecoder().decode(bytes));
   const p=progressSchema.parse(input.progress);
   if(p.characters[0]?.name.toLowerCase()!==name.toLowerCase())return json({error:'First character does not match'},400,headers);
   const progress={...p,notes:'',planner:undefined,characters:p.characters.map(c=>({...c,notes:'',preset:''})),systems:p.systems?{...p.systems,constructionNotes:''}:undefined};
   await env.PROFILES.put(name,JSON.stringify({progress,updatedAt:new Date().toISOString()}));
   return json({ok:true},200,headers);
  }catch{return json({error:'Invalid snapshot or storage failure'},400,headers);}
 }
};
