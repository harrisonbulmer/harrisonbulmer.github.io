export type CookieChoice = 'enabled' | 'disabled' | 'unset';

const cookieName = 'idleon_compass_preferences';
const choiceKey = 'idleon-compass-cookie-choice-v1';

export function cookieChoice(): CookieChoice {
  try {
    const saved = localStorage.getItem(choiceKey);
    return saved === 'enabled' || saved === 'disabled' ? saved : 'unset';
  } catch { return 'unset'; }
}

export function savedPage(): string | undefined {
  if (cookieChoice() !== 'enabled') return undefined;
  try {
    const value = document.cookie.split('; ').find(part => part.startsWith(cookieName + '='));
    if (!value) return undefined;
    const parsed: unknown = JSON.parse(decodeURIComponent(value.slice(cookieName.length + 1)));
    return parsed && typeof parsed === 'object' && 'page' in parsed && typeof parsed.page === 'string' ? parsed.page : undefined;
  } catch { return undefined; }
}

function writeCookie(page?: string) {
  const path = new URL('./', document.baseURI).pathname;
  const value = page === undefined ? '' : encodeURIComponent(JSON.stringify({page}));
  const age = page === undefined ? 0 : 31536000;
  document.cookie = `${cookieName}=${value}; Path=${path}; Max-Age=${age}; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
}

export function chooseCookies(enabled: boolean, page: string) {
  try { localStorage.setItem(choiceKey, enabled ? 'enabled' : 'disabled'); } catch { /* Storage may be unavailable. */ }
  try { writeCookie(enabled ? page : undefined); } catch { /* Cookies may be blocked. */ }
}

export function rememberPage(page: string) {
  if (cookieChoice() === 'enabled') {
    try { writeCookie(page); } catch { /* Cookies may be blocked. */ }
  }
}
