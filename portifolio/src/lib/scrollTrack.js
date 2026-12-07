import { useEffect, useRef } from "react";

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Turns 0..1 page progress into a position 0..count-1 that "holds" at
// every item: each step spends `hold` of its share standing still, and the
// rest moving with a smoothstep. That's why the pinned carousels stop on
// each card instead of sliding endlessly.
export function steppedProgress(progress, count, hold = 0.4) {
  if (count < 2) return 0;
  const r = clamp01(progress) * (count - 1);
  const i = Math.min(count - 2, Math.floor(r));
  const a = clamp01((r - i - hold / 2) / (1 - hold));
  return i + a * a * (3 - 2 * a);
}

// The track is a tall block; inside it, `pin` is position: sticky. While the
// page scrolls across the track, the pin stays put and `onProgress` gets 0..1.
// Returns a ref with scrollTo(progress) to jump to a given step.
export function useScrollTrack({ trackRef, pinRef, enabled, onProgress }) {
  const callback = useRef(onProgress);
  const api = useRef({ scrollTo() {} });

  useEffect(() => {
    callback.current = onProgress;
  });

  useEffect(() => {
    const track = trackRef.current;
    const pin = pinRef.current;
    if (!enabled || !track || !pin) return undefined;

    let span = 0;
    let top = 0;
    const measure = () => {
      span = Math.max(0, track.offsetHeight - pin.offsetHeight);
      top = parseFloat(getComputedStyle(pin).top) || 0;
    };
    const update = () => {
      if (!span) return;
      callback.current(clamp01((top - track.getBoundingClientRect().top) / span));
    };

    measure();
    update();
    window.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(() => {
      measure();
      update();
    });
    observer.observe(track);

    api.current = {
      scrollTo(progress) {
        const target =
          window.scrollY +
          track.getBoundingClientRect().top -
          top +
          span * clamp01(progress);
        window.scrollTo({ top: target, behavior: "smooth" });
      },
    };

    return () => {
      window.removeEventListener("scroll", update);
      observer.disconnect();
      api.current = { scrollTo() {} };
    };
  }, [enabled, trackRef, pinRef]);

  return api;
}

// Eases a value toward a target on every frame (exponential approach).
// render(pos) is called on each frame until it settles.
export function useEasedValue(render, speed = 9) {
  const state = useRef({ pos: 0, target: 0, frame: 0, last: 0 });
  const draw = useRef(render);

  useEffect(() => {
    draw.current = render;
  });

  useEffect(() => {
    const s = state.current;
    return () => {
      // zera o controle também: no StrictMode o efeito desmonta e monta de
      // novo, e um frame cancelado mas "ainda marcado" travava a animação
      cancelAnimationFrame(s.frame);
      s.frame = 0;
      s.last = 0;
    };
  }, []);

  const tick = (now) => {
    const s = state.current;
    const dt = s.last ? Math.min(0.1, (now - s.last) / 1000) : 1 / 60;
    s.last = now;
    s.pos += (s.target - s.pos) * (1 - Math.exp(-dt * speed));
    if (Math.abs(s.target - s.pos) < 0.002) {
      s.pos = s.target;
      s.frame = 0;
      s.last = 0;
    } else {
      s.frame = requestAnimationFrame(tick);
    }
    draw.current(s.pos);
  };

  return {
    state,
    set(target, { immediate = false } = {}) {
      const s = state.current;
      s.target = target;
      if (immediate) {
        cancelAnimationFrame(s.frame);
        s.frame = 0;
        s.pos = target;
        draw.current(target);
        return;
      }
      if (!s.frame) s.frame = requestAnimationFrame(tick);
    },
    redraw() {
      draw.current(state.current.pos);
    },
  };
}
