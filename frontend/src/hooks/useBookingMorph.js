import { useRef } from 'react';
import { flushSync } from 'react-dom';

export default function useBookingMorph() {
  const transitionRef = useRef(null);
  const fallbackRef = useRef(null);
  return function morph(update, { backwards = false, element } = {}) {
    transitionRef.current?.skipTransition();
    fallbackRef.current?.cancel();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { flushSync(update); return; }
    if (typeof document.startViewTransition === 'function') {
      document.documentElement.dataset.bookingMotion = backwards ? 'backward' : 'forward';
      try {
        const transition = document.startViewTransition(() => { flushSync(update); });
        transitionRef.current = transition;
        transition.finished.catch(() => {}).finally(() => {
          if (transitionRef.current === transition) {
            transitionRef.current = null;
            delete document.documentElement.dataset.bookingMotion;
          }
        });
        return;
      } catch { /* The same state update remains available without browser transitions. */ }
    }
    flushSync(update);
    const target = element?.isConnected ? element : document.querySelector('.morphing-step');
    if (target?.animate) fallbackRef.current = target.animate([
      { opacity: .5, transform: `translateX(${backwards ? -10 : 10}px)`, clipPath: 'inset(0 0 2% 0)' },
      { opacity: 1, transform: 'translateX(0)', clipPath: 'inset(0)' }
    ], { duration: 280, easing: 'cubic-bezier(.16,1,.3,1)' });
  };
}
