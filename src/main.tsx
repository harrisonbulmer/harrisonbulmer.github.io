import { createRoot } from 'react-dom/client';
import { App } from './App';
import { AppBoundary } from './AppBoundary';
createRoot(document.getElementById('root')!).render(<AppBoundary><App/></AppBoundary>);
