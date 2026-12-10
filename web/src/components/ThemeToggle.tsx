'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { useCopy } from './useLocale';

type Theme = 'light' | 'dark';
const KEY = 'rw-theme';

// The theme lives on <html data-theme>, set before first paint by layout.tsx's boot script.
const read = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
function apply(t: Theme, remember: boolean) {
  document.documentElement.dataset.theme = t;
  if (remember) try { localStorage.setItem(KEY, t); } catch { /* private mode: this visit only */ }
  listeners.forEach((fn) => fn());
}

/** Light / dark switch in the top bar. Follows the OS until the visitor picks one, then keeps their pick. */
export function ThemeToggle() {
  const c = useCopy();
  const theme = useSyncExternalStore(subscribe, read, () => null);

  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const follow = () => {
      let chosen: string | null = null;
      try { chosen = localStorage.getItem(KEY); } catch { /* none */ }
      if (!chosen) apply(mq.matches ? 'dark' : 'light', false);
    };
    mq.addEventListener('change', follow);
    return () => mq.removeEventListener('change', follow);
  }, []);

  const dark = theme === 'dark';
  return (
    <button type="button" className="gw-theme" aria-label={dark ? c.themeToLight : c.themeToDark} title={dark ? c.themeToLight : c.themeToDark}
      onClick={() => apply(dark ? 'light' : 'dark', true)}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {dark
          ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
          : <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />}
      </svg>
    </button>
  );
}
