import { useState } from 'react';
import { sharedEndpoint, sharedName } from '../shared-profiles';
export type PublishOptions = { enabled:boolean; token:string };
export function SharedPublish({source,options,onChange}:{source:unknown;options:PublishOptions;onChange:(o:PublishOptions)=>void}) {
 const name=sharedName(source);
 if (!name) return null;
 return <div className="panel systemsettings"><h3>Shared profile · {name}</h3>
  {!sharedEndpoint ? <p className="muted">Cloud sharing is awaiting configuration. This import stays local.</p> : <>
   <p className="muted">Publishing makes this imported progress visible to anyone. Notes are excluded. The original JSON is kept local.</p>
   <label><input type="checkbox" checked={options.enabled} onChange={e=>onChange({...options,enabled:e.target.checked})}/> Publish this and future matching imports when applied</label>
   {options.enabled&&<div className="toolbar"><input type="password" autoComplete="off" aria-label="Publish key" placeholder="Publish key" value={options.token} onChange={e=>onChange({...options,token:e.target.value})}/></div>}
  </>}
 </div>;
}
