import type { Entry, Progress } from './schema';
import { importToolbox } from './toolbox-import';
import { matchesAccount, sharedSnapshot, type SharedName } from './shared-profiles';

export async function readClipboardImport(progress:Progress,entries:Entry[],account:SharedName){
 if(!navigator.clipboard?.readText)throw Error('Clipboard access is unavailable. Use Toolbox import to paste the JSON.');
 let text:string;
 try{text=await navigator.clipboard.readText();}
 catch{throw Error('Allow clipboard access in your browser, or paste the JSON on the Toolbox import page.');}
 if(!text.trim())throw Error('Your clipboard is empty. Copy your Toolbox JSON first.');
 let value:unknown;
 try{value=JSON.parse(text);}catch{throw Error('Clipboard does not contain valid JSON.');}
 const result=importToolbox(value,progress,entries);
 if(!matchesAccount(account,sharedSnapshot(value,entries)))throw Error('This JSON does not match '+account+'. Choose the matching player tab first.');
 return {result,text};
}
