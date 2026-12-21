import { relayToolbox } from './toolbox.mjs';

// Deploy only with an explicit comma-separated origin allowlist.
export default {
 async fetch(request, env) {
  const origin = request.headers.get('Origin');
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return new Response('Origin not allowed', { status: 403 });
  const headers = { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin', 'Cache-Control': 'no-store' };
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...headers, 'Access-Control-Allow-Methods': 'GET, OPTIONS' } });
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers });
  const url = new URL(request.url);
  const response = await relayToolbox(url.pathname.replace(/^\/+|\/+$/g, ''), url.searchParams);
  for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
  return response;
 }
};
