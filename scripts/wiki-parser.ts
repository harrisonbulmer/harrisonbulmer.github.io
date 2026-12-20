import { load } from 'cheerio';
import type { Entry } from '../src/schema';
export function parseWikiPage(entry:Entry, title:string, html:string):Entry {
 const $ = load(html);
 $('style,script').remove();
 const clean = (s:string) => s.replace(/\s+/g,' ').trim();
 const sources:Entry['sources'] = [];
 const uses:string[] = [];
 const url = 'https://idleon.wiki/wiki/' + encodeURIComponent(title.replaceAll(' ','_'));
 const value = (label:string) => {
  const row = $('.pi-data').filter((_,el)=>clean($(el).find('.pi-data-label').text()).toLowerCase()===label.toLowerCase()).first();
  return clean(row.find('.pi-data-value').text());
 };
 $('table.wikitable').each((_,table)=>{
  const rows = $(table).find('tr').toArray();
  if(!rows.length) return;
  const headers = $(rows[0]).find('th,td').map((_,el)=>clean($(el).text()).toLowerCase()).get();
  for(const row of rows.slice(1,61)) {
   const cells = $(row).find('td').toArray();
   const text = (i:number) => cells[i] ? clean($(cells[i]).text()) : '';
   if(headers[0]==='source' && headers.includes('type') && text(0)) {
    const href = $(cells[0]).find('a[href^="/wiki/"]').first().attr('href');
    sources.push({label:text(0),note:[text(1),headers.includes('chance') && text(2)!=='—' ? 'Chance: '+text(2) : '',headers.includes('quantity') && text(3)!=='—' ? 'Quantity: '+text(3) : ''].filter(Boolean).join(' · '),...(href?{ref:new URL(href,'https://idleon.wiki').href}:{})});
   }
   if(headers[0]==='name' && headers.includes('type') && text(0)) uses.push(text(0)+' · '+text(2));
   if(headers[0]==='item' && headers.includes('qty') && text(0)) sources.push({label:text(0),note:'Recipe ingredient · Quantity: '+text(1)});
  }
 });
 const bonus = value('Bonus');
 const sourceText = value('Source');
 if(!sources.length && sourceText) sources.push({label:sourceText,note:'Listed in the wiki infobox.'});
 return {...entry,sourceUrl:url,description:bonus ? entry.name+' — '+bonus+'.' : entry.description,
  sources:sources.length?sources:entry.sources,uses:uses.length?Array.from(new Set(uses)):entry.uses};
}
