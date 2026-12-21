import fs from 'node:fs/promises';
import { load } from 'cheerio';

const cache='.wiki-cache/planning';
await fs.mkdir(cache,{recursive:true});
const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const tabs={};
for(let tab=1;tab<=7;tab++){
 const url=`https://www.digitaltq.com/wiki/idleon/anvil-tab-${tab}`;
 const file=`${cache}/anvil-tab-${tab}.html`;
 let html;
 try{if(process.argv.includes('--refresh'))throw Error('Refresh');html=await fs.readFile(file,'utf8');}
 catch{
  const response=await fetch(url);
  if(!response.ok)throw Error(`${url}: ${response.status}`);
  html=await response.text();await fs.writeFile(file,html);
  await new Promise(resolve=>setTimeout(resolve,1500));
 }
 const $=load(html);
 const names=[];
 $('table').each((_,table)=>{
  const rows=$(table).find('tr');
  if(!/Item.*Materials.*Level.*EXP.*Unlock/i.test(rows.first().text().replace(/\s+/g,' ')))return;
  rows.slice(1).each((_,row)=>{const name=$(row).find('td').first().text().trim();if(name)names.push(name);});
 });
 if(names.length<10)throw Error(`No valid recipe table on ${url}`);
 for(const name of names){const key=normalize(name);if(key)tabs[key]=tab;}
 console.log(`Anvil ${tab}: ${names.length} entries`);
}
await fs.writeFile('src/data/anvil-tabs.json',JSON.stringify({sources:Array.from({length:7},(_,i)=>`https://www.digitaltq.com/wiki/idleon/anvil-tab-${i+1}`),tabs},null,2)+'\n');
