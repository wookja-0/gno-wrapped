'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { Flip } from './Flip';
import { askMotion, Tilt } from './Tilt';
import { CardBack, CardFace, CARD_H, CARD_R, CARD_W, type CardVM } from './TradingCard';
import { useCopy } from './useLocale';
import { useReducedMotion } from './useReducedMotion';

/** A CARD_W x CARD_H card drawn `w` px wide. */
export function Scaled({ w, children }: { w: number; children: ReactNode }) {
  return (
    <div style={{ width: w, height: Math.round((w * CARD_H) / CARD_W) }}>
      <div style={{ width: CARD_W, height: CARD_H, transform: `scale(${w / CARD_W})`, transformOrigin: '0 0' }}>{children}</div>
    </div>
  );
}
const radius = (w: number) => ({ '--tilt-r': `${Math.round((CARD_R * w) / CARD_W)}px` }) as CSSProperties;

/**
 * A trading card on the page (on a recap, or the intro's sample): it tilts in its rarity's foil, and
 * a tap holds it up close, flown to the middle of the screen over a dimmed page, where it turns over
 * to its back and, on a phone, follows the phone's tilt. Esc, a tap outside or × puts it back.
 * `label` names the card on the page, `title` the view up close; `showcase` turns it by itself;
 * `lite` draws it on the page without its pixel foils (CardFace), for many cards at once.
 */
export function LiveCard({ vm, label, title, width = 280, showcase = false, lite = false }: { vm: CardVM; label: string; title: string; width?: number; showcase?: boolean; lite?: boolean }) {
  const [open, setOpen] = useState(false);
  const thumb = useRef<HTMLButtonElement>(null);
  const press = useRef<[number, number] | null>(null);
  const wasOpen = useRef(false);
  // back on the page: focus returns to the card (it was hidden while held up close)
  useEffect(() => {
    if (open) wasOpen.current = true;
    else if (wasOpen.current) thumb.current?.focus();
  }, [open]);
  return (
    <>
      <button
        ref={thumb}
        type="button"
        className="gw-live-card"
        aria-label={label}
        aria-haspopup="dialog"
        style={{ visibility: open ? 'hidden' : undefined }}
        onPointerDown={(e) => { press.current = [e.clientX, e.clientY]; }}
        onClick={(e) => {
          const p = press.current;
          press.current = null;
          if (e.detail > 0 && p && Math.hypot(e.clientX - p[0], e.clientY - p[1]) >= 8) return; // that was a tilt, not a tap
          askMotion();
          setOpen(true);
        }}
      >
        <Tilt max={12} touch showcase={showcase} holo={vm.rarity} style={radius(width)}>
          <Scaled w={width}><CardFace vm={vm} live lite={lite} /></Scaled>
        </Tilt>
      </button>
      {open && <CardUpClose vm={vm} title={title} from={thumb} onClosed={() => setOpen(false)} />}
    </>
  );
}

function CardUpClose({ vm, title, from, onClosed }: { vm: CardVM; title: string; from: RefObject<HTMLButtonElement | null>; onClosed: () => void }) {
  const c = useCopy();
  const reduced = useReducedMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  // as large as the screen allows, up to 460 px wide
  const [w] = useState(() => Math.round(Math.min(window.innerWidth * 0.86, (window.innerHeight * 0.8 * CARD_W) / CARD_H, 460)));

  // the transform that puts the big card where the small one sits on the page
  const onThumb = () => {
    const a = from.current?.getBoundingClientRect(), b = stage.current?.getBoundingClientRect();
    if (!a || !b) return 'none';
    return `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px, ${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${a.width / b.width})`;
  };
  const onThumbRef = useRef(onThumb);
  useEffect(() => { onThumbRef.current = onThumb; });

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    d.showModal();
    // it flies up from the page, turning once on the way
    if (!reduced) stage.current?.animate([{ transform: `${onThumbRef.current()} rotateY(-180deg)` }, { transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.2,.9,.25,1.04)' });
    return () => d.close();
  }, [reduced]);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    if (reduced || !stage.current) return onClosed();
    dialog.current?.setAttribute('data-closing', '');
    const a = stage.current.animate([{ transform: 'none' }, { transform: onThumb() }], { duration: 340, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    a.onfinish = onClosed;
    a.oncancel = onClosed;
  };

  return (
    <dialog
      ref={dialog}
      className="gw-cardpop"
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => { if (e.target === e.currentTarget) close(); }} // the dimmed page around it
    >
      <button type="button" className="gw-visit-close gw-cardpop-close" onClick={close} aria-label={c.dismiss}>×</button>
      <div ref={stage} className="gw-cardpop-stage">
        <Tilt max={16} touch gyro holo={vm.rarity} style={radius(w)}>
          <Flip label={c.cardFlip} front={<Scaled w={w}><CardFace vm={vm} live /></Scaled>} back={<Scaled w={w}><CardBack vm={vm} /></Scaled>} />
        </Tilt>
      </div>
      <p className="gw-cardpop-hint">{c.cardHint}</p>
    </dialog>
  );
}
