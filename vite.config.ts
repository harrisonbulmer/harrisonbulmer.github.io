import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { toolboxRelayPlugin } from './scripts/toolbox-relay-plugin';

export default defineConfig({
 plugins: [react(), toolboxRelayPlugin()],
 base: './',
 define: { __BUILD_ID__: JSON.stringify(process.env.GITHUB_SHA?.slice(0,7) || 'local') }
});
