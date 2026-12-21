export type PublicPlayer = { mainChar: string; rank?: number };

export function relayAddress(value: string): string {
 const url = new URL(value);
 const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
 if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash) {
  throw new Error('Use an HTTPS relay address without credentials, query parameters or fragments.');
 }
 if (!url.pathname.endsWith('/')) url.pathname += '/';
 return url.href;
}

export function publicPlayers(value: unknown): PublicPlayer[] {
 const players = (value as { players?: unknown } | null)?.players;
 if (!Array.isArray(players)) return [];
 return players.filter((p): p is PublicPlayer => !!p && typeof p.mainChar === 'string' && !!p.mainChar.trim());
}

export async function fetchPublicToolbox(base: string, kind: 'names' | 'profile', name: string, signal: AbortSignal): Promise<unknown> {
 const url = new URL(kind, relayAddress(base));
 url.searchParams.set(kind === 'names' ? 'q' : 'name', name.trim());
 const response = await fetch(url, { signal, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' });
 const body = await response.json().catch(() => null);
 if (!response.ok) throw new Error(body?.error || `Toolbox relay returned ${response.status}.`);
 if (!body) throw new Error('The relay returned an unreadable response.');
 return body;
}
