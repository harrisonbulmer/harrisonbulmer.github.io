import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { snapshotSchema, type Entry } from '../src/schema';
import { parseWikiPage } from './wiki-parser';
import { buildCatalog, catalogFetchedAt } from './wiki-catalog';
import { applyCollectionSources, type LocationIndex } from './wiki-locations';
const args = new Set(process.argv.slice(2));
const fixture = args.has('--fixture'), dry = args.has('--dry-run');
const seed = snapshotSchema.parse(JSON.parse(await readFile('src/data/seed.json','utf8')));
type Parsed = {parse?:{title:string;text:string};error?:{info?:string;code?:string}};
const pause = (ms:number) => new Promise(r => setTimeout(r,ms));
let lastRequest = 0;
let oldestPage=Infinity;
async function fetchPage(entry:Entry):Promise<Parsed> {
 const url = new URL('https://idleon.wiki/api.php');
 url.search = new URLSearchParams({action:'parse',format:'json',formatversion:'2',prop:'text',page:entry.name}).toString();
 const path = '.wiki-cache/' + createHash('sha256').update(url.href).digest('hex') + '.json';
 if(!args.has('--refresh')) {
  try { const data=JSON.parse(await readFile(path,'utf8')) as Parsed; oldestPage=Math.min(oldestPage,(await stat(path)).mtimeMs); return data; } catch { /* fetch */ }
 }
 await pause(Math.max(0,1500 - (Date.now()-lastRequest)));
 lastRequest = Date.now();
 const response = await fetch(url,{headers:{'User-Agent':'IdleonCompass/1.0 (local wiki snapshot tool)'},signal:AbortSignal.timeout(20000)});
 if(!response.ok) throw new Error('Wiki returned HTTP ' + response.status);
 const data = await response.json() as Parsed;
 if(data.error && data.error.code!=='missingtitle') throw new Error(data.error.info || 'Wiki API error');
 await mkdir('.wiki-cache',{recursive:true});
 await writeFile(path,JSON.stringify(data));
 oldestPage=Math.min(oldestPage,Date.now());
 return data;
}
async function main() {
 const sample = fixture ? JSON.parse(await readFile('scripts/fixtures/wiki-pages.json','utf8')) as Record<string,Parsed> : {};
 const entries:Entry[] = [];
 let matched = 0;
 const catalog = fixture ? [] : await buildCatalog(args.has('--refresh'));
 if(!fixture && !catalog.some(e=>e.kind==='card')) throw new Error('Card table could not be read');
 if(!fixture) await pause(1500);
 for(const entry of seed.entries.filter(e=>fixture || !['stamp','statue'].includes(e.kind))) {
  const data = fixture ? sample[entry.name] : await fetchPage(entry);
  if(data?.parse?.text) {
   entries.push(parseWikiPage(entry,data.parse.title,data.parse.text));
   matched++;
  } else {
   entries.push(entry);
   if(!fixture) console.warn('No wiki page for '+entry.name+'; keeping seed entry.');
  }
 }
 if(!matched) throw new Error('No wiki pages could be parsed');
 const raw = [...new Map([...catalog,...entries].map(e=>[e.id,e])).values()];
 const index:LocationIndex=JSON.parse(await readFile('src/data/source-locations.json','utf8'));
 const special:LocationIndex=JSON.parse(await readFile('src/data/special-locations.json','utf8'));
 const extra:Record<string,string>=JSON.parse(await readFile('src/data/collection-sources.json','utf8'));
 const merged=applyCollectionSources(raw,{...index,...special},extra);
 const dates=[catalogFetchedAt(),Number.isFinite(oldestPage)?new Date(oldestPage).toISOString():null].filter((v):v is string=>v!==null).sort();
 const result = snapshotSchema.parse({fetchedAt:fixture?null:dates[0]||null,sourceUrl:seed.sourceUrl,entries:merged});
 if(dry) { console.log(JSON.stringify(result,null,2)); return; }
 await writeFile('src/data/wiki.snapshot.json',JSON.stringify(result,null,2)+'\n');
 console.log('Wrote '+merged.length+' entries, including '+catalog.length+' catalog entries.');
}
main().catch(error => { console.error('Ingestion failed. Existing snapshot was preserved.',error); process.exitCode=1; });
