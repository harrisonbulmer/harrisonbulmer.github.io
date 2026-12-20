import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

async function files(dir, prefix='') {
 const result=[];
 for (const entry of await fs.readdir(dir,{withFileTypes:true})) {
  const relative=prefix+entry.name;
  if (entry.isDirectory()) result.push(...await files(path.join(dir,entry.name),relative+'/'));
  else if (relative!=='sw.js') result.push(relative);
 }
 return result.sort();
}
const output='dist';
const paths=await files(output);
const template=await fs.readFile('scripts/service-worker-template.js','utf8');
const hash=createHash('sha256').update(template);
for (const file of paths) hash.update(file).update(await fs.readFile(path.join(output,file)));
const build=hash.digest('hex').slice(0,16);
const shell=paths.filter(p=>p.startsWith('assets/')||p==='icon.svg'||p==='manifest.webmanifest');
const art=paths.filter(p=>/\.(png|webp|gif|jpg|jpeg)$/i.test(p));
const worker=template.replace('__BUILD_JSON__',JSON.stringify(build))
 .replace('__SHELL_JSON__',JSON.stringify(shell)).replace('__ART_JSON__',JSON.stringify(art));
await fs.writeFile(path.join(output,'sw.js'),worker);
console.log(`Service worker ${build} prepared for ${art.length} artwork files.`);
