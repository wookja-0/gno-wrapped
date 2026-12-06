'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { personaColors, pix } from '@/lib/art';
import { CONFIG } from '@/lib/config';
import { SAMPLE_IDS, sampleCardVm } from '@/lib/summary';
import { PERSONA_TITLES } from '@/lib/wrapped';
import { LiveCard, Scaled } from './LiveCard';
import { Pixel } from './pixel';
import { CardBack, CARD_H, CARD_W, WEAVE } from './TradingCard';
import { useCopy } from './useLocale';
import { useHydrated, useNarrow } from './useReducedMotion';

// A pixel arrow toward the address field: left beside the form, turned up when the panel sits under it.
const ARROW = pix(['...A...', '..AA...', '.AAAAAA', 'AAAAAAA', '.AAAAAA', '..AA...', '...A...'], { A: '#FFD166' }, 3);
// the deck's previous / next buttons
const CHEVRON = ['..A', '.AA', 'AA.', '.AA', '..A'];
const PREV = pix(CHEVRON, { A: '#F4F6FF' }, 3), NEXT = pix(CHEVRON.map((r) => [...r].reverse().join('')), { A: '#F4F6FF' }, 3);
const mod = (a: number, n: number) => ((a % n) + n) % n;
const SWIPE = 40; // px sideways, on a touch screen, to move the deck
const N = SAMPLE_IDS.length, EVERY = 4200, PICK_PAUSE = 8000; // ms per card; ms held after a dot is picked
// where a card sits by its place in the deck: -1 back left, 0 in front, 1 back right; ±2 are on their
// way out (left) or in (right), hidden a little smaller behind the side cards, so they never reach
// past the panel
const PLACE: Record<number, { dx: number; rot: number; s: number; z: number; shown: boolean }> = {
  [-2]: { dx: -0.8, rot: -6, s: 0.9, z: 0, shown: false },
  [-1]: { dx: -1, rot: -9, s: 1, z: 1, shown: true },
  0: { dx: 0, rot: 0, s: 1, z: 3, shown: true },
  1: { dx: 1, rot: 9, s: 1, z: 2, shown: true },
  2: { dx: 0.8, rot: 6, s: 0.9, z: 0, shown: false },
};

/**
 * The intro's "Which one are you?": a deck of sample cards, one per persona, three fanned out. Every
 * few seconds the one at the back right comes to the front. Previous / next buttons, a swipe on a
 * touch screen and nine dots move it by hand, and a line under it names the card in front. The deck holds still
 * under the pointer, with focus in it (a card held up close too) and off screen, and for a while
 * after it's moved by hand. A card coming to the front spins once round, showing its back on the way,
 * then turns slowly by itself; a tap holds a card up close. Under reduced motion the cards still
 * change, in place, without the spin or the slide. Then a button back to the address field.
 * The cards are drawn lite (pixel art as images, no pixel foils: a foil's every pixel would restyle
 * on each frame of the front card's turn; up close they're whole) and only in the browser: the
 * server sends an empty deck of the same height, not the cards' images.
 */
export function PersonaPick() {
  const c = useCopy();
  const narrow = useNarrow();
  const hydrated = useHydrated();
  const w = narrow ? 178 : 200, spread = narrow ? 44 : 54; // the fan fits a phone's panel
  const [front, setFront] = useState(SAMPLE_IDS.indexOf('realm-hopper'));
  const [held, setHeld] = useState(false); // pointer or focus in the deck
  const [seen, setSeen] = useState(false);
  const [picked, setPicked] = useState(0); // dots picked: a count, so each pick restarts the pause
  const deck = useRef<HTMLDivElement>(null);
  const touch = useRef<[number, number] | null>(null); // where a finger went down on the deck
  const go = (i: number) => { setPicked((n) => n + 1); setFront(mod(i, N)); }; // by hand: then a pause

  useEffect(() => {
    const el = deck.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!picked) return;
    const t = setTimeout(() => setPicked(0), PICK_PAUSE);
    return () => clearTimeout(t);
  }, [picked]);
  useEffect(() => {
    if (held || !seen || picked) return;
    const t = setInterval(() => setFront((i) => (i + 1) % N), EVERY);
    return () => clearInterval(t);
  }, [held, seen, picked]);

  const title = (i: number) => c.personaTitle(SAMPLE_IDS[i], PERSONA_TITLES[SAMPLE_IDS[i]]);
  return (
    <section className="gw-pick" aria-labelledby="gw-pick-title">
      <h2 id="gw-pick-title" className="gw-h3">{c.introPick}</h2>
      <p className="gw-pick-lede">{c.introPickLede}</p>
      <div
        ref={deck}
        className="gw-fan"
        style={{ height: Math.round((w * CARD_H) / CARD_W) + 28, ['--spread' as string]: `${spread}px`, ['--gw-weave' as string]: hydrated ? WEAVE : undefined } as CSSProperties}
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false); }}
        onPointerDown={(e) => { touch.current = e.pointerType === 'touch' ? [e.clientX, e.clientY] : null; }}
        onPointerUp={(e) => {
          const t = touch.current;
          touch.current = null;
          if (!t) return;
          const dx = e.clientX - t[0], dy = e.clientY - t[1];
          if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) go(front + (dx < 0 ? 1 : -1)); // a swipe left brings the next
        }}
      >
        {hydrated && [-2, -1, 0, 1, 2].map((d) => {
          const i = (front + d + N) % N, id = SAMPLE_IDS[i], at = PLACE[d], vm = sampleCardVm(c, CONFIG.CURRENT_SEASON.id, id);
          return (
            <div
              key={id}
              className="gw-fan-slot"
              data-place={d === 0 ? 'front' : at.shown ? 'side' : 'off'}
              inert={!at.shown}
              aria-hidden={!at.shown || undefined}
              style={{ ['--dx' as string]: at.dx, ['--rot' as string]: `${at.rot}deg`, ['--s' as string]: at.s, zIndex: at.z } as CSSProperties}
            >
              <div className="gw-fan-flip">
                <div className="gw-fan-face">
                  <LiveCard vm={vm} label={c.sampleCardOpen(title(i))} title={c.sampleCardTitle} width={w} showcase={d === 0} lite />
                </div>
                <div className="gw-fan-face gw-fan-back" aria-hidden="true"><Scaled w={w}><CardBack vm={vm} lite /></Scaled></div>
              </div>
            </div>
          );
        })}
        <button type="button" className="gw-fan-arrow gw-fan-prev" aria-label={c.samplePrev} onClick={() => go(front - 1)}><Pixel art={PREV} /></button>
        <button type="button" className="gw-fan-arrow gw-fan-next" aria-label={c.sampleNext} onClick={() => go(front + 1)}><Pixel art={NEXT} /></button>
      </div>
      <div className="gw-fan-dots" role="group" aria-label={c.sampleDeck}>
        {SAMPLE_IDS.map((id, i) => (
          <button
            key={id}
            type="button"
            className="gw-fan-dot"
            aria-label={c.sampleShow(title(i))}
            aria-current={i === front || undefined}
            style={{ ['--ph' as string]: personaColors(id).mid } as CSSProperties}
            title={title(i)}
            onClick={() => go(i)}
          />
        ))}
      </div>
      <p className="gw-fan-pos">{c.samplePos(title(front), front + 1, N)}</p>
      <button type="button" className="gw-pick-cta" onClick={() => { const el = document.getElementById('gw-addr'); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); el?.focus({ preventScroll: true }); }}>
        <span className="gw-pick-arrow"><Pixel art={ARROW} /></span>
        {c.introPickCta}
      </button>
    </section>
  );
}
