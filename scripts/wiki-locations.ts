import { load } from 'cheerio';
import type { Entry } from '../src/schema';
import activityLocations from '../src/data/activity-locations.json';
import skillLocations from '../src/data/skill-locations.json';

export type Location = {label:string;world:number;ref?:string};
export type LocationIndex = Record<string,Location[]>;
const key=(s:string)=>s.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const text=(s:string)=>s.replace(/\s+/g,' ').trim();
const url=(s:string)=>'https://idleon.wiki/wiki/'+s.split('/').map(p=>encodeURIComponent(p.replaceAll(' ','_'))).join('/');
const cleanHeading=(s:string)=>text(s).replace(/\[edit.*$/i,'').trim();
const worldNames=['Blunder Hills','Yum Yum Desert','Frostbite Tundra','Hyperion Nebula',"Smolderin' Plateau",'Spirited Valley','Shimmerfin Deep'];
const boxes=['BH','YYD','FT','HN','SP','SV','SD'];

export function buildLocationIndex(pages:Record<string,string>):LocationIndex {
 const index:LocationIndex={};
 const add=(name:string,loc:Location)=>{
  const k=key(name); if(!k)return;
  const list=index[k]||[];
  if(!list.some(x=>x.world===loc.world&&x.label===loc.label))index[k]=[...list,loc];
 };
 const maps:Record<string,number>={};
 const worldPage=load(pages.Worlds||'');
 let world=0;
 worldPage('h2,h3').each((_,el)=>{
  const name=cleanHeading(worldPage(el).text());
  const match=name.match(/^World (\d+)\s*[-–]/i);
  if(el.tagName==='h2'){world=match?Number(match[1]):0;return;}
  if(!world||world>7)return;
  const map=name.replace(/^[A-Z0-9]+\s*-\s*/,'');
  maps[key(map)]=world;
 });
 worldNames.forEach((n,i)=>{maps[key(n)]=i+1;});
 for(const [name,w] of Object.entries(maps))add('place '+name,{label:'Visit '+name.replace(/\b\w/g,c=>c.toUpperCase()),world:w,ref:url('Worlds')});
 const bestiary=load(pages.Bestiary||'');
 bestiary('.mainpage-box').each((_,box)=>{
  const image=bestiary(box).find('h2 img,h3 img').first().attr('src')||'';
  const n=boxes.findIndex(b=>image.includes('/'+b+'_header.'));
  if(n<0)return;
  bestiary(box).find('.tile-bottom h3 a').each((_,a)=>{
   const name=text(bestiary(a).text());
   add(name,{label:'Defeating '+name,world:n+1,ref:url(name)});
  });
 });
 worldNames.forEach((name,i)=>{
  const q=load(pages['Quests/'+name]||'');
  q('h3').each((_,el)=>{
   const npc=cleanHeading(q(el).text());
   if(npc)add(npc,{label:'Quest from '+npc,world:i+1,ref:url('Quests/'+name)});
  });
 });
 const skills:Record<string,string>={Mining:'Mining',Choppin:'Chopping',Catching:'Catching',Trapping:'Trapping',Worship:'Worship'};
 for(const [page,verb] of Object.entries(skills)){
  const $=load(pages[page]||'');
  $('table').each((_,table)=>{
   const rows=$(table).find('tr').toArray();
   const headers=$(rows[0]).find('th,td').map((_,c)=>text($(c).text())).get();
   const product=headers.indexOf('Product'), area=headers.indexOf('Area');
   const critter=headers.includes('Critter')&&headers.includes('Location');
   const reward=headers.indexOf('Reward');
   if(!(product>=0&&area>=0)&&!critter&&!(page==='Worship'&&reward>=0&&area>=0))return;
   for(const row of rows.slice(1)){
    const cells=$(row).find('td').toArray();
    const cell=(i:number,prefix='')=>text($(cells[i]).text()).replace(new RegExp('^'+prefix+'\\s*','i'),'').trim();
    const resource=critter?cell(0):cell(product>=0?product:reward,product>=0?'Product':'Reward');
    const areaCell=cells[critter?headers.indexOf('Location'):area];
    const linked=$(areaCell).find('a').map((_,a)=>text($(a).text())).get();
    const areaNames=linked.length?linked:[cell(critter?headers.indexOf('Location'):area,'Area')];
    for(const place of areaNames){
     const w=maps[key(place)]; if(!w||!resource)continue;
     const label=verb+' '+resource;
     add(label,{label,world:w,ref:url(page)});
     add(resource,{label,world:w,ref:url(page)});
     add(verb+' '+cell(0),{label,world:w,ref:url(page)});
     if(verb==='Chopping')add('Choppin '+cell(0),{label,world:w,ref:url(page)});
     if(verb==='Mining')add('Mining '+resource.replace(/ Ore$/i,''),{label,world:w,ref:url(page)});
     // The source tables sometimes use plural names for singular resources.
     const plural=/[^aeiou]y$/i.test(resource)?resource.slice(0,-1)+'ies':/f$/i.test(resource)?resource.slice(0,-1)+'ves':resource+'s';
     add(verb+' '+plural,{label:verb+' '+plural,world:w,ref:url(page)});
    }
   }
  });
 }
 const fishing=load(pages.Fishing||'');
 fishing('table').each((_,table)=>{
  const rows=fishing(table).find('tr').toArray();
  const headers=fishing(rows[0]).find('th,td').map((_,c)=>text(fishing(c).text())).get();
  if(!headers.includes('Fish')||!headers.includes('Depth'))return;
  for(const row of rows.slice(1)){
   const cells=fishing(row).find('td');
   const name=text(cells.first().text());
   const type=text(cells.eq(1).text());
   const w=type.includes('Equinox')?3:type.includes('Trench')?7:2;
   if(name){
    const loc={label:'Fishing '+name,world:w,ref:url('Fishing')};
    // Fish are listed in the bestiary as well. Use the fishing source.
    index[key(name)]=[loc];
    index[key('Fishing '+name)]=[loc];
   }
  }
 });
 return index;
}

export function enrichLocations(entry:Entry,index:LocationIndex):Entry {
 if(!['stamp','statue','card'].includes(entry.kind))return entry;
 const found:Location[]=[];
 const lookup=(name:string)=>{
  const k=key(name);
  const activity=(activityLocations as LocationIndex)[k];
  const namedSkill=Object.entries(skillLocations.namedSources).find(([s])=>key(s)===k)?.[1];
  const mining=/^Mining (.+)$/i.exec(name);
  const alias=mining&&(skillLocations.miningAliases as Record<string,string>)[mining[1]];
  const skill=Object.entries(skillLocations.skillWorlds).find(([s])=>key(s)===k||k.startsWith(key(s)+' '));
  const spelunking=/^Spelunking (.+)$/i.exec(name);
  const matches=index[k]||activity||namedSkill||(alias?index[key('Mining '+alias)]:undefined)
   ||(spelunking?[{label:'Spelunking '+spelunking[1],world:7,ref:url('Spelunking')}]:undefined)
   ||(skill?[{label:name,world:skill[1],ref:url(skill[0])}]:[]);
  for(const loc of matches){
   const skillSource=/^(Mining|Choppin|Chopping|Catching|Fishing|Trapping|Worship) /i.test(name);
   const label=alias?loc.label:skillSource?name.replace(/^Choppin /i,'Chopping '):loc.label;
   const normalized={...loc,label:label==='Catching Fly'?'Catching Flies':label};
   if(!found.some(x=>x.world===normalized.world&&x.label===normalized.label))found.push(normalized);
  }
 };
 const lookupPlace=(name:string,buy:boolean)=>{
  for(const loc of index['place '+key(name)]||[]){
   const item={...loc,label:loc.label.replace(/^Visit /,buy?'Buy at ':'Found in ')};
   if(!found.some(x=>x.world===item.world&&x.label===item.label))found.push(item);
  }
 };
 for(const source of entry.sources){
  for(const part of source.label.split(/,\s*/)){
   const name=part.replace(/\s*\(via .*$/i,'').split(' — ')[0].trim();
   if(/^(random events|level up gift|start|and more|etc\.?|—)$/i.test(name))continue;
   const before=found.length;
   lookup(name);
   if(found.length===before)lookupPlace(name,!!source.ref?.includes('Vendors'));
  }
 }
 if(entry.kind==='card'&&!found.length)lookup(entry.name.replace(/ Card$/i,''));
 const locations=found.sort((a,b)=>a.world-b.world||a.label.localeCompare(b.label));
 // Keep a single sorting world while exposing every verified location.
 const sources=entry.sources.map(s=>({...s,note:s.note.startsWith('First listed source is in World ')?'Wiki acquisition sources':s.note}));
 return {...entry,sources,world:locations[0]?.world||0,locations};
}

export function applyCollectionSources(entries:Entry[],index:LocationIndex,extra:Record<string,string>):Entry[]{
 return entries.map(e=>{
  const source=extra[e.id]&&e.kind==='card'&&!e.sources.length
   ?{...e,sources:[{label:extra[e.id],note:'Listed on the card’s wiki page.',ref:e.sourceUrl}]}:e;
  return enrichLocations(source,index);
 });
}
