import type { Plugin } from 'vite';
import { relayToolbox } from '../relay/toolbox.mjs';

export function toolboxRelayPlugin(): Plugin {
 const install = (server: { middlewares: { use: (fn: (req: any, res: any, next: () => void) => void) => void } }) => {
  server.middlewares.use((req, res, next) => {
   const url = new URL(req.url || '/', 'http://localhost');
   if (!url.pathname.startsWith('/api/toolbox/')) return next();
   if (req.method !== 'GET') { res.writeHead(405); res.end(); return; }
   if (req.headers['sec-fetch-site'] === 'cross-site' || (req.headers.origin && req.headers.origin !== `http://${req.headers.host}` && req.headers.origin !== `https://${req.headers.host}`)) {
    res.writeHead(403); res.end(); return;
   }
   void relayToolbox(url.pathname.slice('/api/toolbox/'.length), url.searchParams).then(async response => {
    res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
    res.end(await response.text());
   }).catch(() => { if (!res.headersSent) res.writeHead(502); res.end(); });
  });
 };
 return { name: 'local-toolbox-relay', configureServer: install, configurePreviewServer: install };
}
