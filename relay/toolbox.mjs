// Public, read-only Toolbox endpoints. Never forward credentials or arbitrary URLs.
const upstream = 'https://profiles.idleontoolbox.workers.dev/api';
const json = (body, status = 200) => new Response(JSON.stringify(body), {
 status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
});

export async function relayToolbox(path, query) {
 const name = (query.get(path === 'names' ? 'q' : 'name') || '').trim();
 if (!['names', 'profile'].includes(path) || name.length < (path === 'names' ? 2 : 1) || name.length > 64 || /[\u0000-\u001f]/.test(name)) {
  return json({ error: 'Enter a valid main character name.' }, 400);
 }
 const target = path === 'names'
  ? `${upstream}/leaderboards/names?q=${encodeURIComponent(name)}`
  : `${upstream}/profiles/?profile=${encodeURIComponent(name)}`;
 try {
  // Toolbox limits profile responses to its site origin. The relay requests only
  // the same public, unauthenticated profile endpoint used by its website.
  const response = await fetch(target, {
   headers: { Origin: 'https://idleontoolbox.com', 'Content-Type': 'application/json' },
   signal: AbortSignal.timeout(15000), redirect: 'error', cache: 'no-store'
  });
  if (response.status === 403) return json({ error: 'This profile is private or unavailable on Toolbox.' }, 403);
  if (response.status === 404) return json({ error: 'No shared profile was found.' }, 404);
  if (!response.ok) return json({ error: 'Toolbox could not complete the request. Try again later.' }, 502);
  return json(await response.json());
 } catch {
  return json({ error: 'Could not reach Toolbox. Try again later.' }, 502);
 }
}
