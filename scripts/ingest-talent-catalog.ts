import { writeFile } from 'node:fs/promises';
const url='https://raw.githubusercontent.com/Morta1/IdleonToolbox/main/data/website-data/talents.json';
const response=await fetch(url);
if(!response.ok)throw Error('Talent catalog HTTP '+response.status);
const data=await response.json() as Record<string,Record<string,{skillIndex:number;description?:string}>>;
const catalog:Record<number,{name:string;group:string;description:string}>={};
const label=(s:string)=>s.replaceAll('_',' ').toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
for(const [group,talents] of Object.entries(data))for(const [name,t] of Object.entries(talents)){
 if(Number.isInteger(t.skillIndex))catalog[t.skillIndex]={name:label(name),group:label(group),description:(t.description||'').replaceAll('_',' ')};
}
await writeFile('src/data/talent-catalog.json',JSON.stringify(catalog)+'\n');
console.log('Imported '+Object.keys(catalog).length+' talent definitions.');
