import { useEffect, useRef, useState } from 'react';
import { fetchPublicToolbox, publicPlayers, relayAddress, type PublicPlayer } from './import/public-toolbox';

const storageKey = 'compass.toolboxRelay';
function initialRelay() {
 try { const saved = localStorage.getItem(storageKey); if (saved) return saved; } catch { /* storage may be disabled */ }
 const configured = import.meta.env.VITE_TOOLBOX_RELAY_URL;
 if (configured) return configured;
 if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return new URL('/api/toolbox/', location.origin).href;
 return '';
}

export function PublicToolboxImport({ onProfile, onReset }: { onProfile: (value: unknown) => void; onReset: () => void }) {
 const [relay, setRelay] = useState(initialRelay);
 const [address, setAddress] = useState(relay);
 const [name, setName] = useState('');
 const [players, setPlayers] = useState<PublicPlayer[]>([]);
 const [status, setStatus] = useState('');
 const [busy, setBusy] = useState(false);
 const request = useRef<AbortController | null>(null);
 useEffect(() => () => request.current?.abort(), []);

 function saveRelay() {
  try {
   const validated = relayAddress(address.trim());
   setRelay(validated); setAddress(validated);
   try { localStorage.setItem(storageKey, validated); } catch { /* current session still works */ }
   setStatus('Relay address set for this browser.');
  } catch { setStatus('Enter a valid HTTPS relay address, or a local HTTP address.'); }
 }
 async function lookup(kind: 'names' | 'profile', selected = name) {
  if (!relay || !selected.trim()) return;
  request.current?.abort();
  const controller = new AbortController(); request.current = controller;
  const timer = window.setTimeout(() => controller.abort(), 20000);
  setBusy(true); setStatus(''); setPlayers([]); onReset();
  try {
   const result = await fetchPublicToolbox(relay, kind, selected, controller.signal);
   if (request.current !== controller) return;
   if (kind === 'names') {
    const matches = publicPlayers(result); setPlayers(matches);
    setStatus(matches.length ? 'Select the matching main character to preview its shared profile.' : 'No matching names found. Try the exact main character name.');
   } else {
    setName(selected); onProfile(result);
   }
  } catch (error) {
   if (request.current !== controller) return;
   setStatus(controller.signal.aborted ? 'The request timed out. Try again.' : error instanceof Error && error.message !== 'Failed to fetch' ? error.message : 'Could not reach the relay. Check your connection and relay address.');
  } finally {
   window.clearTimeout(timer);
   if (request.current === controller) { setBusy(false); request.current = null; }
  }
 }
 return <section className="panel systemsettings"><h2>Import by character name</h2>
  <p className="muted">Search Toolbox’s public leaderboard names, then load a shared profile for review. Use the main character name. Other character names may not be searchable. Private profiles cannot be imported this way.</p>
  {!relay && <p className="muted">The shared website needs a configured Toolbox relay. See the README for setup, or use JSON import below.</p>}
  <form className="toolbar" onSubmit={e => { e.preventDefault(); void lookup(name.trim().length >= 2 ? 'names' : 'profile'); }}>
   <input aria-label="Main character name" placeholder="Main character name" value={name} maxLength={64} onChange={e => { request.current?.abort(); request.current = null; setBusy(false); setName(e.target.value); setPlayers([]); setStatus(''); onReset(); }}/>
   <button className="primary" disabled={!relay || !name.trim() || busy}>Search</button>
   <button type="button" className="secondary" disabled={!relay || !name.trim() || busy} onClick={() => void lookup('profile')}>Load exact name</button>
  </form>
  {busy && <p role="status">Contacting Toolbox…</p>}
  {status && <p role="status" className="muted">{status}</p>}
  {players.length > 0 && <div className="toolbar">{players.map(p => <button className="secondary" key={p.mainChar} onClick={() => void lookup('profile', p.mainChar)}>{p.mainChar}</button>)}</div>}
  <details><summary>Relay settings</summary><p className="muted">Name lookup sends the name to this relay and Toolbox. Use a relay you trust.</p>
   <div className="toolbar"><input aria-label="Toolbox relay URL" placeholder="https://your-relay.example/" value={address} onChange={e => setAddress(e.target.value)}/><button className="secondary" type="button" onClick={saveRelay}>Set relay</button></div>
  </details>
 </section>;
}
