/**
 * Motion system: tiny hooks (IntersectionObserver + requestAnimationFrame, no
 * libraries) whose *character* — tilt depth, parallax depth, easing, sheen —
 * comes from the theme's `MOTION_PROFILE` below and the theme's motion.scss.
 *
 * - Off entirely when the merchant turns `<theme>_motion` off, when the visitor
 *   asks for reduced motion, on save-data connections, and on the server.
 * - `<theme>_motion_intensity` (low / medium / high) scales every amplitude.
 * - Pointer tilt only runs on fine pointers (no tilt on touch screens);
 *   parallax pauses when its element is off screen.
 */
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { MOTION_PROFILE, THEME_ID } from './motion-profile';

type Motion = { on: boolean; k: number; fine: boolean };
const MotionContext = createContext<Motion>({ on: false, k: 0, fine: false });

const SCALE: Record<string, number> = { low: 0.5, medium: 1, high: 1.5 };

function settingValue(value: unknown): unknown {
  if (Array.isArray(value)) return settingValue(value[0]);
  if (value && typeof value === 'object' && 'value' in value) return (value as { value: unknown }).value;
  return value;
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const { theme } = useTwilight();
  const settings = (theme?.settings ?? {}) as Record<string, unknown>;
  const enabled = settingValue(settings[`${THEME_ID}_motion`]) !== false;
  const level = String(settingValue(settings[`${THEME_ID}_motion_intensity`]) ?? 'medium');
  const [env, setEnv] = useState({ ok: false, fine: false });
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const sync = () => setEnv({ ok: !reduce.matches && !saveData, fine: fine.matches });
    sync();
    reduce.addEventListener?.('change', sync);
    return () => reduce.removeEventListener?.('change', sync);
  }, []);
  const value = useMemo<Motion>(
    () => ({ on: enabled && env.ok, k: SCALE[level] ?? 1, fine: env.fine }),
    [enabled, env, level],
  );
  return (
    <MotionContext.Provider value={value}>
      <div className={`m-root m-root--${THEME_ID}${value.on ? ' m-on' : ''}`} style={{ ['--m-k' as string]: value.k }}>
        {children}
      </div>
    </MotionContext.Provider>
  );
}

export function useMotion() {
  return useContext(MotionContext);
}

/** Adds `is-in` once the element scrolls into view (stays in). Visible at once when motion is off. */
export function useReveal<T extends HTMLElement>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const { on } = useMotion();
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!on || !el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [on]);
  return [ref, !on || seen];
}

/** Pointer-driven 3D tilt: writes `--rx`, `--ry`, `--mx`, `--my` on the element, once per frame. */
export function useTilt<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null);
  const { on, k, fine } = useMotion();
  useEffect(() => {
    const el = ref.current;
    if (!on || !fine || !el) return;
    const max = MOTION_PROFILE.tilt * k;
    let frame = 0;
    let px = 0.5;
    let py = 0.5;
    const paint = () => {
      frame = 0;
      el.style.setProperty('--rx', `${((0.5 - py) * max).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${((px - 0.5) * max).toFixed(2)}deg`);
      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    };
    const move = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      px = (event.clientX - box.left) / box.width;
      py = (event.clientY - box.top) / box.height;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const leave = () => {
      px = 0.5;
      py = 0.5;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [on, k, fine]);
  return ref;
}

/** Scroll parallax: writes `--py` (-1…1, 0 = centred in the viewport) while the element is on screen. */
export function useParallax<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null);
  const { on } = useMotion();
  useEffect(() => {
    const el = ref.current;
    if (!on || !el) return;
    let frame = 0;
    let visible = false;
    const paint = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const centre = box.top + box.height / 2;
      const p = (centre - window.innerHeight / 2) / (window.innerHeight / 2 + box.height / 2);
      el.style.setProperty('--py', Math.max(-1, Math.min(1, p)).toFixed(3));
    };
    const onScroll = () => {
      if (visible && !frame) frame = requestAnimationFrame(paint);
    };
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      onScroll();
    });
    io.observe(el);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [on]);
  return ref;
}

/** Reveal wrapper: `<Reveal as="section" className="…">` gets `m-reveal` and `is-in` when seen. */
export function Reveal({
  className = '',
  children,
  delay = 0,
  id,
}: {
  className?: string;
  children: ReactNode;
  delay?: number;
  id?: string;
}) {
  const [ref, seen] = useReveal<HTMLElement>();
  return (
    <section
      ref={ref}
      id={id}
      className={`${className} m-reveal${seen ? ' is-in' : ''}`}
      style={delay ? { ['--m-delay' as string]: `${delay}ms` } : undefined}
    >
      {children}
    </section>
  );
}

/**
 * Motion for a whole subtree of existing markup (the merchant's home blocks):
 * sections (`.x-sec`, `.s-block`) reveal as they scroll in, `.tilt` elements
 * follow the pointer in 3D, and `[data-parallax]`/hero media drift on scroll.
 * Sections already on screen when motion starts are shown at once (no flash).
 */
export function MotionScope({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { on, k, fine } = useMotion();
  useEffect(() => {
    const root = ref.current;
    if (!on || !root) return;
    const sections = Array.from(root.querySelectorAll<HTMLElement>(MOTION_PROFILE.reveal));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    sections.forEach((section) => {
      const box = section.getBoundingClientRect();
      section.classList.add('m-reveal');
      if (box.top < window.innerHeight * 0.9) section.classList.add('is-in');
      else io.observe(section);
    });

    const layers = Array.from(root.querySelectorAll<HTMLElement>(MOTION_PROFILE.parallax));
    let frame = 0;
    const paint = () => {
      frame = 0;
      const h = window.innerHeight;
      layers.forEach((layer) => {
        const box = layer.getBoundingClientRect();
        if (box.bottom < 0 || box.top > h) return;
        const p = (box.top + box.height / 2 - h / 2) / (h / 2 + box.height / 2);
        layer.style.setProperty('--py', Math.max(-1, Math.min(1, p)).toFixed(3));
      });
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    if (layers.length) {
      paint();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    let tiltFrame = 0;
    let current: HTMLElement | null = null;
    let px = 0.5;
    let py = 0.5;
    const max = MOTION_PROFILE.tilt * k;
    const paintTilt = () => {
      tiltFrame = 0;
      if (!current) return;
      current.style.setProperty('--rx', `${((0.5 - py) * max).toFixed(2)}deg`);
      current.style.setProperty('--ry', `${((px - 0.5) * max).toFixed(2)}deg`);
      current.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      current.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    };
    const move = (event: PointerEvent) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('.tilt');
      if (current && current !== target) {
        current.style.setProperty('--rx', '0deg');
        current.style.setProperty('--ry', '0deg');
      }
      current = target && root.contains(target) ? target : null;
      if (!current) return;
      const box = current.getBoundingClientRect();
      px = (event.clientX - box.left) / box.width;
      py = (event.clientY - box.top) / box.height;
      if (!tiltFrame) tiltFrame = requestAnimationFrame(paintTilt);
    };
    const leave = () => {
      if (current) {
        current.style.setProperty('--rx', '0deg');
        current.style.setProperty('--ry', '0deg');
      }
      current = null;
    };
    if (fine) {
      root.addEventListener('pointermove', move);
      root.addEventListener('pointerleave', leave);
    }
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerleave', leave);
      if (frame) cancelAnimationFrame(frame);
      if (tiltFrame) cancelAnimationFrame(tiltFrame);
      sections.forEach((section) => section.classList.remove('m-reveal', 'is-in'));
    };
  }, [on, k, fine]);
  return (
    <div ref={ref} className={`m-scope ${className}`.trim()}>
      {children}
    </div>
  );
}
