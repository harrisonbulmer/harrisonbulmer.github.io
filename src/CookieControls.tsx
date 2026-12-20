import { useEffect, useRef, useState } from 'react';
import { chooseCookies, cookieChoice } from './preferences';

export function CookieControls({page, open, onClose}: {page: string; open: boolean; onClose: () => void}) {
  const [choice, setChoice] = useState(cookieChoice);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);
  const select = (enabled: boolean) => {
    chooseCookies(enabled, page);
    setChoice(enabled ? 'enabled' : 'disabled');
    onClose();
  };
  const actions = <div className="cookieactions">
    <button className="primary" onClick={() => select(true)}>Enable cookies</button>
    <button className="secondary" onClick={() => select(false)}>Decline cookies</button>
  </div>;
  return <>
    {choice === 'unset' && !open && <section className="cookiebanner" aria-label="Cookie preferences">
      <div><b>Remember your place</b><p>Optional cookies remember your last page on this device. Your game progress stays in browser storage. No analytics cookies are used.</p></div>
      {actions}
    </section>}
    <dialog ref={dialog} className="cookiedialog" onCancel={onClose} onClose={onClose}>
      <h2>Cookie preferences</h2>
      <p>Optional cookies remember your last page on this device for up to a year. Your game progress stays in browser storage. No analytics cookies are used.</p>
      <p>Current choice · {choice === 'enabled' ? 'Enabled' : choice === 'disabled' ? 'Declined' : 'Not set'}</p>
      {actions}<button className="textbutton" onClick={onClose}>Close</button>
    </dialog>
  </>;
}
