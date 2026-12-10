'use client';

import { useEffect, useRef, useState } from 'react';
import { LOCALE_NAMES, LOCALE_SHORT, LOCALE_TAGS, LOCALES } from '@/lib/i18n';
import { setLocale, useCopy, useLocale } from './useLocale';
import { Icon } from './web';

const GLOBE = ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M3.6 9h16.8', 'M3.6 15h16.8', 'M12 3a14 14 0 0 1 0 18', 'M12 3a14 14 0 0 0 0 18'];
const CHEVRON = ['m6 9 6 6 6-6'];
const CHECK = ['m5 12.5 4.5 4.5L19 7.5'];

/**
 * The language menu in the top bar: a globe, the current language's code and a chevron; the list
 * names each language in itself, with its code. Esc, a click outside or a pick closes it.
 */
export function LangToggle() {
  const locale = useLocale();
  const c = useCopy();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="gw-lang" ref={root}>
      <button ref={button} type="button" className="gw-lang-button" aria-haspopup="true" aria-expanded={open} aria-label={`${c.language}: ${LOCALE_NAMES[locale]}`} onClick={() => setOpen((x) => !x)}>
        <Icon d={GLOBE} size={16} />
        <span className="gw-lang-code">{LOCALE_SHORT[locale]}</span>
        <span className="gw-lang-chev"><Icon d={CHEVRON} size={14} /></span>
      </button>
      {open && (
        <ul className="gw-lang-menu" aria-label={c.language}>
          {LOCALES.map((l) => (
            <li key={l}>
              <button type="button" aria-label={LOCALE_NAMES[l]} aria-current={l === locale || undefined} autoFocus={l === locale}
                onClick={() => { setLocale(l); setOpen(false); button.current?.focus(); }}>
                <span className="gw-lang-check">{l === locale && <Icon d={CHECK} size={15} />}</span>
                <span className="gw-lang-name" lang={LOCALE_TAGS[l]}>{LOCALE_NAMES[l]}</span>
                <span className="gw-lang-tag">{LOCALE_SHORT[l]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
