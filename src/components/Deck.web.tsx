import React, { forwardRef, startTransition, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { GAP, landing, PULL, settling, stretch } from '../lib/motion';
import { useTheme } from '../theme';
import type { DeckHandle, DeckProps } from './Deck';
import { Edge } from './Edge';
import { PullNote } from './PullNote';

/**
 * One story per screen. The story stays under your finger and the next one follows right behind it.
 * While you drag, only one property of one layer changes. After you let go, the browser's graphics thread
 * finishes the move by itself, so nothing else on the page can make it stutter.
 */
export const Deck = forwardRef(function Deck<T extends { id: string }>({ items, render, onIndex, onRefresh, refreshing, hint, bg }: DeckProps<T>, ref: React.Ref<DeckHandle>) {
  const { c } = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [h, setH] = useState(0);
  const [at, setAt] = useState(0);
  const [pull, setPull] = useState<'idle' | 'pull' | 'go'>('idle');
  const last = items.length - 1;
  // Everything that changes during a swipe lives here and never waits for React.
  const m = useRef({ pos: 0, at: 0, step: 1, more: 0, last, anim: null as Animation | null, drag: null as null | { id: number; x: number; y: number; from: number; going: boolean; track: { t: number; y: number }[] }, eatClick: 0, wheel: { sum: 0, t: 0, lock: 0 } }).current;
  m.last = last;

  const place = (pos: number) => { m.pos = pos; if (strip.current) strip.current.style.transform = `translate3d(0,${-pos * m.step}px,0)`; };
  /** Where the page may rest. On a phone that lies on its side a story is taller than the screen, so it may rest anywhere between its top and its end. */
  const home = () => Math.max(m.at, Math.min(m.at + m.more, m.pos));
  /** Stops a running move where it is right now. */
  const hold = () => {
    if (!m.anim || !strip.current) return;
    const y = new DOMMatrix(getComputedStyle(strip.current).transform).m42;
    m.anim.cancel();
    m.anim = null;
    place(-y / m.step);
  };
  const tell = useCallback((i: number) => {
    if (i === m.at) return;
    m.at = i;
    onIndex?.(i);
    startTransition(() => setAt(i));
  }, [onIndex]);
  /** Glides to a story, keeping the speed of the finger. `speed` is in stories per second. */
  const settle = (to: number, speed = 0, quiet = matchMedia('(prefers-reduced-motion: reduce)').matches) => {
    hold();
    const from = m.pos, left = to - from;
    place(to);
    tell(Math.floor(to + 0.001));
    if (quiet || Math.abs(left) * m.step < 1 || !strip.current?.animate) return;
    const frames: Keyframe[] = [];
    let t = 0;
    for (; t < 0.9; t += 1 / 60) {
      const rest = settling(left, speed, t);
      frames.push({ transform: `translate3d(0,${-(to - rest) * m.step}px,0)` });
      if (Math.abs(rest) * m.step < 0.3) break;
    }
    frames.push({ transform: `translate3d(0,${-to * m.step}px,0)` });
    const anim = strip.current.animate(frames, { duration: frames.length * (1000 / 60), easing: 'linear' });
    m.anim = anim;
    anim.onfinish = () => { if (m.anim === anim) m.anim = null; };
  };
  useImperativeHandle(ref, () => ({
    goTo: (i, animated = true) => {
      const to = Math.max(0, Math.min(m.last, i));
      // A long way: jump next to it first, so the move is always one short glide.
      if (animated && Math.abs(to - m.pos) > 1.5) { hold(); place(to - Math.sign(to - m.pos)); }
      settle(to, 0, !animated);
    },
  }));

  useLayoutEffect(() => {
    const el = box.current!;
    const size = () => {
      const n = Math.round(el.clientHeight);
      if (!n) return; // Hidden behind another tab.
      // Too low for a whole story: the story keeps a good size, and the finger moves through it.
      const tall = n < 340 ? 460 : n;
      m.step = tall + GAP;
      m.more = (tall - n) / m.step;
      hold();
      setH(tall);
      place(m.at);
    };
    size();
    const watch = new ResizeObserver(size);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  useLayoutEffect(() => { if (!m.anim && !m.drag?.going) place(m.at); }, [h]);

  // The first time, the deck lifts a little to show that more is waiting below.
  useEffect(() => {
    if (!hint || !h || last < 1) return;
    const t = setTimeout(() => {
      if (m.drag || m.at !== 0 || m.anim || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      strip.current?.animate([{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(0,-76px,0)', offset: 0.45, easing: 'cubic-bezier(.3,0,.2,1)' }, { transform: 'translate3d(0,0,0)' }], { duration: 1150, easing: 'cubic-bezier(.3,0,.2,1)' });
    }, 1300);
    return () => clearTimeout(t);
  }, [hint, !!h, last > 0]);

  useEffect(() => {
    const el = box.current!;
    const down = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      hold();
      m.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: m.pos, going: false, track: [] };
    };
    const move = (e: PointerEvent) => {
      const d = m.drag;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.going) {
        // Sideways belongs to the panels of the story.
        if (Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy)) { m.drag = null; if (Math.abs(m.pos - home()) > 0.001) settle(home()); return; }
        if (Math.abs(dy) < 6 || Math.abs(dy) < Math.abs(dx)) return;
        d.going = true;
        d.y = e.clientY;
        try { el.setPointerCapture(e.pointerId); } catch { /* The finger is already gone. */ }
      }
      d.track.push({ t: e.timeStamp, y: e.clientY });
      if (d.track.length > 12) d.track.shift();
      const pos = stretch(d.from - (e.clientY - d.y) / m.step, m.last + m.more);
      place(pos);
      if (onRefresh) { const far = -pos * m.step; const s = far > PULL ? 'go' : far > 8 ? 'pull' : 'idle'; setPull((p) => (p === s ? p : s)); }
    };
    const up = (e: PointerEvent) => {
      const d = m.drag;
      if (!d || e.pointerId !== d.id) return;
      m.drag = null;
      if (!d.going) { if (Math.abs(m.pos - home()) > 0.001) settle(home()); return; }
      m.eatClick = e.timeStamp;
      // Speed over the last tenth of a second. Holding still first means no speed.
      const recent = d.track.filter((p) => e.timeStamp - p.t < 100);
      const a = recent[0], b = recent[recent.length - 1];
      const speed = a && b && b.t > a.t ? -((b.y - a.y) / (b.t - a.t)) * (1000 / m.step) : 0;
      if (onRefresh && -m.pos * m.step > PULL) onRefresh();
      setPull('idle');
      if (m.more) {
        const top = m.at, end = top + m.more, free = m.pos + speed * 0.16;
        if (e.type === 'pointercancel' || (m.pos >= top && m.pos <= end)) settle(Math.max(top, Math.min(end, free)), speed);
        else if (m.pos > end) settle(top < m.last && (m.pos - end > 0.1 || speed > 0.8) ? top + 1 : end, speed);
        else settle(top > 0 && (top - m.pos > 0.1 || speed < -0.8) ? top - 1 : top, speed);
        return;
      }
      settle(e.type === 'pointercancel' ? m.at : landing(m.pos, d.from, m.at, speed, m.last), speed);
    };
    // Letting go after a swipe is not a tap.
    const click = (e: MouseEvent) => { if (m.eatClick && e.timeStamp - m.eatClick < 350) { e.preventDefault(); e.stopPropagation(); } m.eatClick = 0; };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const w = m.wheel, quiet = e.timeStamp - w.t > 160;
      if (quiet) w.sum = 0;
      w.t = e.timeStamp;
      if (e.timeStamp < w.lock && !quiet) return;
      w.sum += e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
      if (Math.abs(w.sum) < 40) return;
      // First to the end of this story, then to the next one.
      if (m.more && (w.sum > 0 ? m.pos < m.at + m.more - 0.01 : m.pos > m.at + 0.01)) { settle(Math.max(m.at, Math.min(m.at + m.more, m.pos + (Math.sign(w.sum) * 120) / m.step))); w.sum = 0; w.lock = e.timeStamp + 60; return; }
      settle(Math.max(0, Math.min(m.last, m.at + Math.sign(w.sum))), Math.sign(w.sum) * 2);
      w.sum = 0;
      w.lock = e.timeStamp + 700;
    };
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !el.offsetParent || document.querySelector('[role="dialog"]')) return;
      if (/^(input|textarea|select)$/i.test((e.target as HTMLElement)?.tagName ?? '')) return;
      const by = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key];
      if (!by) return;
      e.preventDefault();
      if (m.more && (by > 0 ? m.pos < m.at + m.more - 0.01 : m.pos > m.at + 0.01)) { settle(Math.max(m.at, Math.min(m.at + m.more, m.pos + (by * 120) / m.step))); return; }
      settle(Math.max(0, Math.min(m.last, m.at + by)));
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('click', click, true);
    el.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('keydown', key);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('click', click, true);
      el.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', key);
    };
  }, [onRefresh, tell]);

  const first = Math.max(0, at - 2), shown = items.slice(first, at + 4);
  return (
    <div ref={box} style={{ position: 'relative', flex: 1, minHeight: 0, overflow: 'hidden', touchAction: 'pan-x', userSelect: 'none', WebkitUserSelect: 'none', overscrollBehavior: 'none', background: bg ?? c.bg }}>
      <div ref={strip} style={{ position: 'absolute', inset: 0, willChange: 'transform' }}>
        {onRefresh ? <div style={{ position: 'absolute', left: 0, right: 0, top: -48, height: 40 }}><PullNote state={refreshing ? 'busy' : pull} /></div> : null}
        {h > 0 ? shown.map((x, n) => {
          const i = first + n;
          return (
            <div key={x.id} inert={i !== at} style={{ position: 'absolute', left: 0, right: 0, top: i * (h + GAP), height: h, overflow: 'hidden', contain: 'strict', borderRadius: '16px 16px 0 0', boxShadow: '0 -1px 11px rgba(0,0,0,0.16)', background: bg ?? c.bg }}>
              {render(x, i, i === at, h)}
              <Edge />
            </div>
          );
        }) : null}
      </div>
    </div>
  );
}) as <T extends { id: string }>(p: DeckProps<T> & { ref?: React.Ref<DeckHandle> }) => React.ReactElement;
