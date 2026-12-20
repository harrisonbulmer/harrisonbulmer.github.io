export type Theme = 'light' | 'dark';
const key = 'idleon-compass-theme-v1';
export function readTheme(): Theme {
 try { return localStorage.getItem(key) === 'dark' ? 'dark' : 'light'; }
 catch { return 'light'; }
}
export function saveTheme(theme: Theme) {
 try { localStorage.setItem(key, theme); } catch { /* Browser storage may be unavailable. */ }
}
