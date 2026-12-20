import { defineConfig, type Plugin, type Connect } from 'vite';
import react from '@vitejs/plugin-react';
const profileRoute:Connect.NextHandleFunction=async(req,res,next)=>{
 const url=new URL(req.url||'/','http://localhost');
 if(!url.pathname.endsWith('/api/toolbox-profile'))return next();
 const name=(url.searchParams.get('name')||'').trim();
 const send=(status:number,body:string)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(body);};
 if(req.method!=='GET'||!/^[a-zA-Z0-9 _.-]{1,40}$/.test(name))return send(400,'{"error":"Invalid profile name"}');
 try{
  const response=await fetch('https://profiles.idleontoolbox.workers.dev/api/profiles/?profile='+encodeURIComponent(name),{signal:AbortSignal.timeout(20000)});
  if(!response.ok)return send(response.status===404?404:502,'{"error":"Toolbox profile unavailable"}');
  const body=await response.text();
  if(body.length>12000000)return send(502,'{"error":"Profile too large"}');
  send(200,body);
 }catch{send(502,'{"error":"Toolbox profile unavailable"}');}
};
const toolboxImport:Plugin={
 name:'local-toolbox-import',
 configureServer(server){server.middlewares.use(profileRoute);},
 configurePreviewServer(server){server.middlewares.use(profileRoute);}
};
export default defineConfig({ plugins: [react(),toolboxImport], base: './' });
