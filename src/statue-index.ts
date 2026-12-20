import index from './data/toolbox-index.json';
const aliases:Record<string,string>={expbookstatue:'expstatue',dragonwarriorstatue:'dragonstatue',reefcoralstatue:'coralstatue'};
export function statueIndex(name:string):number|undefined{
 const key=name.toLowerCase().replace(/[^a-z0-9]/g,'');
 return (index.statueIndex as Record<string,number>)[aliases[key]||key];
}
