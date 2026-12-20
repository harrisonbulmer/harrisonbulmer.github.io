import { createRoot } from 'react-dom/client';
import { App } from './App';
import { AppBoundary } from './AppBoundary';
createRoot(document.getElementById('root')!).render(<AppBoundary><App/></AppBoundary>);
if(import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load',()=>{navigator.serviceWorker.register(new URL('./sw.js',document.baseURI)).catch(()=>{});});
