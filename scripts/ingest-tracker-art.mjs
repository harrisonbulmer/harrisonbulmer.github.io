import fs from 'node:fs/promises';
import path from 'node:path';

// Sprite names come from the public Toolbox file index. Cache the index locally
// with: node scripts/ingest-tracker-art.mjs --refresh-index
const root='https://raw.githubusercontent.com/Morta1/IdleonToolbox/main/';
const cache='.wiki-cache/planning';
await fs.mkdir(cache,{recursive:true});
const indexFile=path.join(cache,'toolbox-paths.json');
if(process.argv.includes('--refresh-index')){
 const res=await fetch('https://api.github.com/repos/Morta1/IdleonToolbox/git/trees/main?recursive=1');
 if(!res.ok)throw Error('Unable to read Toolbox sprite index');
 await fs.writeFile(indexFile,JSON.stringify((await res.json()).tree.map(x=>x.path)));
}
const paths=new Set(JSON.parse(await fs.readFile(indexFile,'utf8')));
const planning=JSON.parse(await fs.readFile('src/data/planning-catalog.json','utf8'));
const pets=JSON.parse(await fs.readFile(path.join(cache,'companions.json'),'utf8'));
const jobs=new Map();
function add(key,source){if(paths.has(source))jobs.set(key,source);}
for(const r of planning.recipes)add('recipe-'+r.id,`public/data/${r.id}.png`);
for(const p of planning.pets){const raw=pets[p.index]?.rawName;if(raw)add('pet-'+p.index,`public/monsters/${raw}/static.png`);}
for(const v of planning.vault)add('vault-'+v.index,`public/data/VaultUpg${v.index}.png`);
for(let i=1;i<=30;i++)add('coin-'+i,`public/data/Coins${i}.png`);
for(let i=1;i<=40;i++)for(const tier of ['G','O','Z'])add(`statue-${tier}-${i}`,`public/data/Statue${tier}${i}.png`);
await fs.mkdir('public/tracker-art',{recursive:true});
const manifest={};let failures=0;
const queue=[...jobs];
async function worker(){for(;;){const job=queue.shift();if(!job)return;const [key,source]=job;const file=key+'.png';
 if(!/^[\w-]+\.png$/.test(file))continue;
 const dest=path.join('public/tracker-art',file);
 try{if(process.argv.includes('--refresh-pets')&&key.startsWith('pet-'))throw Error('Refresh pet icon');await fs.access(dest);}catch{
  try{const res=await fetch(root+source);if(!res.ok)throw Error(String(res.status));await fs.writeFile(dest,Buffer.from(await res.arrayBuffer()));}
  catch{failures++;continue;}
  await new Promise(resolve=>setTimeout(resolve,120));
 }
 manifest[key]=source;
}}
await Promise.all(Array.from({length:6},worker));
await fs.writeFile('src/data/tracker-art.json',JSON.stringify(manifest,null,1)+'\n');
console.log(`Bundled ${Object.keys(manifest).length} sprites; ${failures} downloads failed.`);
