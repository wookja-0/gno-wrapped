'use client';

import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import type { Rarity } from '@/lib/wrapped';
import { useReducedMotion } from './useReducedMotion';

// rotateX, rotateY (deg), glare x, y (%), light (0–1): one spring each, so the card follows the
// pointer with a little weight and settles back with a soft wobble when it's let go
const FOLLOW = { k: 0.07, d: 0.24 }, SETTLE = { k: 0.025, d: 0.11 };
const REST = [0, 0, 50, 50, 0];
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

/** iOS asks before a page may read the phone's tilt; call this from a tap, before a `gyro` Tilt mounts. */
export function askMotion() {
  const D = typeof DeviceOrientationEvent === 'undefined' ? undefined : (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> });
  D?.requestPermission?.().catch(() => {});
}

/**
 * Tilts its content toward the pointer with a glare that follows it, like a card in the hand.
 * A mouse or pen tilts it on hover; with `touch`, so does a finger dragged sideways across it
 * (vertical drags still scroll the page); with `gyro`, so does tilting the phone (one card at a
 * time: the one held up close); with `showcase`, it turns slowly by itself while nobody holds it and
 * it's on screen. Descendants get, for effects that follow it:
 *   --gx/--gy  the light's position (0–100%)       --tx/--ty  the same from the centre (-1–1)
 *   --fx       how far along the diagonal (0–1)    --pc       how far from the centre (0–1)
 *   --bx/--by  a background position (37–63%)      --o        how lit the card is (0–1)
 * `holo` lays a rarity's foil over it (rare, epic, legendary; globals.css). Off under
 * prefers-reduced-motion, where the foil shows faintly and still.
 * `shape` clips the glare and foil: 'orbit' to a badge inside its orbit ring, 'badge' to a bare
 * badge, 'rect' to rounded corners (--tilt-r, 16px by default).
 */
export function Tilt({ children, shape = 'rect', max = 10, touch = false, gyro = false, showcase = false, holo, className, style }: {
  children: ReactNode; shape?: 'orbit' | 'badge' | 'rect'; max?: number; touch?: boolean; gyro?: boolean; showcase?: boolean; holo?: Rarity; className?: string; style?: CSSProperties;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const spring = useRef({ x: [...REST], v: [0, 0, 0, 0, 0], to: [...REST], cfg: SETTLE, raf: 0, last: 0 });
  const dragging = useRef<number | null>(null); // the touch pointer tilting it
  const held = useRef(false); // a pointer is on it: the phone's tilt waits

  const paint = () => {
    const el = ref.current;
    if (!el) return;
    const [rx, ry, gx, gy, o] = spring.current.x;
    const s = el.style;
    s.setProperty('--rx', `${rx.toFixed(2)}deg`);
    s.setProperty('--ry', `${ry.toFixed(2)}deg`);
    s.setProperty('--gx', `${gx.toFixed(1)}%`);
    s.setProperty('--gy', `${gy.toFixed(1)}%`);
    s.setProperty('--tx', ((gx - 50) / 50).toFixed(3));
    s.setProperty('--ty', ((gy - 50) / 50).toFixed(3));
    s.setProperty('--fx', ((gx + gy) / 200).toFixed(3));
    s.setProperty('--pc', Math.min(1, Math.hypot(gx - 50, gy - 50) / 50).toFixed(3));
    s.setProperty('--bx', `${(37 + gx * 0.26).toFixed(1)}%`);
    s.setProperty('--by', `${(37 + gy * 0.26).toFixed(1)}%`);
    s.setProperty('--o', Math.max(0, Math.min(1, o)).toFixed(3));
  };
  const step = (t: number) => {
    const m = spring.current;
    const dt = m.last ? Math.min(4, (t - m.last) / (1000 / 60)) : 1; // in 60 Hz frames, so 120 Hz screens move alike
    m.last = t;
    let moving = false;
    for (let i = 0; i < 5; i++) {
      m.v[i] = (m.v[i] + (m.to[i] - m.x[i]) * m.cfg.k * dt) * Math.pow(1 - m.cfg.d, dt);
      m.x[i] += m.v[i] * dt;
      if (Math.abs(m.to[i] - m.x[i]) > 0.01 || Math.abs(m.v[i]) > 0.01) moving = true;
    }
    if (!moving) { m.x = [...m.to]; m.v = [0, 0, 0, 0, 0]; m.last = 0; }
    paint();
    m.raf = moving ? requestAnimationFrame(step) : 0;
  };
  const go = (to: number[], cfg: typeof FOLLOW) => {
    const m = spring.current;
    m.to = to;
    m.cfg = cfg;
    if (!m.raf) m.raf = requestAnimationFrame(step);
  };
  // x, y: where the light is, 0–1 across the card; light: how bright
  const aim = (x: number, y: number, light = 1) => go([(0.5 - y) * 2 * max, (x - 0.5) * 2 * max, x * 100, y * 100, light], FOLLOW);

  const point = (clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    held.current = true;
    el.dataset.tilting = '';
    aim(Math.min(1, Math.max(0, (clientX - r.left) / r.width)), Math.min(1, Math.max(0, (clientY - r.top) / r.height)));
  };
  const rest = () => {
    dragging.current = null;
    held.current = false;
    if (ref.current) delete ref.current.dataset.tilting;
    go(REST, SETTLE);
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced || !touch || e.pointerType !== 'touch') return;
    dragging.current = e.pointerId;
    point(e.clientX, e.clientY);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    if (e.pointerType === 'touch' ? dragging.current === e.pointerId : true) point(e.clientX, e.clientY);
  };
  const end = (e: PointerEvent<HTMLDivElement>) => { if (e.pointerType !== 'touch' || dragging.current === e.pointerId) rest(); };

  // the phone's tilt, measured from how it's held: that rest point drifts after it, so the card
  // re-centres within a few seconds instead of staying stuck at an angle
  const aimRef = useRef(aim);
  useEffect(() => { aimRef.current = aim; });
  useEffect(() => {
    if (!gyro || reduced) return;
    let base: [number, number] | null = null;
    const on = (e: DeviceOrientationEvent) => {
      if (held.current || e.beta === null || e.gamma === null) return;
      base = base ? [base[0] + (e.beta - base[0]) * 0.01, base[1] + (e.gamma - base[1]) * 0.01] : [e.beta, e.gamma];
      aimRef.current(0.5 + clamp((e.gamma - base[1]) / 16) * 0.45, 0.5 + clamp((e.beta - base[0]) / 18) * 0.45);
    };
    window.addEventListener('deviceorientation', on);
    return () => window.removeEventListener('deviceorientation', on);
  }, [gyro, reduced]);
  // a slow figure of eight, only while it's on screen
  useEffect(() => {
    const el = ref.current;
    if (!showcase || reduced || !el) return;
    let raf = 0, t0 = 0;
    const loop = (t: number) => {
      t0 ||= t;
      if (!held.current) aimRef.current(0.5 + 0.3 * Math.sin((t - t0) / 1700), 0.5 + 0.2 * Math.sin((t - t0) / 1100), 0.8);
      raf = requestAnimationFrame(loop);
    };
    const seen = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(loop);
    });
    seen.observe(el);
    return () => { seen.disconnect(); cancelAnimationFrame(raf); };
  }, [showcase, reduced]);
  useEffect(() => () => cancelAnimationFrame(spring.current.raf), []);

  return (
    <div
      ref={ref}
      className={`gw-tilt gw-tilt-${shape} ${touch ? 'gw-tilt-touch' : ''} ${className ?? ''}`}
      style={style}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={end}
    >
      <div className="gw-tilt-inner">
        {children}
        {holo && holo !== 'common' && <div className={`gw-holo gw-holo-${holo}`} aria-hidden="true" />}
        <div className="gw-tilt-glare" aria-hidden="true" />
      </div>
    </div>
  );
}
