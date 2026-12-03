'use client';

// Drop-in replacement for framer-motion's `motion` that keeps the first paint steady.
//
// framer-motion renders an element's `initial` state (usually opacity 0) into the
// server HTML, so content stayed invisible until the page's JavaScript finished
// loading, then faded and slid into place. With this wrapper:
// - scroll reveals (`initial` + `whileInView`) are rendered visible on the server;
//   only elements that start below the screen are hidden (off-screen, instantly)
//   and fade in as the visitor scrolls to them;
// - entrance animations (`initial` + `animate`) are skipped for elements that are
//   part of the server-rendered page, and still play for things added later
//   (opening the menu, success messages, cart animations).
// Everything else is passed through to framer-motion unchanged.

import { forwardRef, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { motion as framerMotion, useInView } from 'framer-motion';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const INSTANT = { duration: 0 };
const noRef = { current: null };
const noopSubscribe = () => () => {};

// True only while React is hydrating server HTML (the server snapshot is used then).
function useIsHydrating() {
  return useSyncExternalStore(noopSubscribe, () => false, () => true);
}

const hasStart = (initial: unknown) => initial !== undefined && initial !== false;

function wrap(tag: string) {
  const Base = (framerMotion as any)[tag];
  const Wrapped = forwardRef<Element, any>(function SteadyMotion(props, outerRef) {
    const { initial, animate, whileInView, viewport, transition, ...rest } = props;
    const hydratingNow = useIsHydrating();
    const [mountedDuringHydration] = useState(hydratingNow);
    const isReveal = whileInView !== undefined && hasStart(initial);

    const ref = useRef<Element | null>(null);
    const setRef = useCallback(
      (node: Element | null) => {
        ref.current = node;
        if (typeof outerRef === 'function') outerRef(node);
        else if (outerRef) outerRef.current = node;
      },
      [outerRef]
    );

    const inView = useInView((isReveal ? ref : noRef) as any, {
      once: viewport?.once ?? false,
      amount: viewport?.amount,
      margin: viewport?.margin,
    });

    // Elements that start below the screen are hidden so they can fade in on scroll.
    const [startsOffScreen, setStartsOffScreen] = useState(false);
    useIsoLayoutEffect(() => {
      if (!isReveal || !ref.current) return;
      const r = ref.current.getBoundingClientRect();
      if (r.top > window.innerHeight || r.bottom < 0) setStartsOffScreen(true);
      // Only the position at mount matters.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (isReveal) {
      const show = !startsOffScreen || inView;
      return (
        <Base
          ref={setRef}
          {...rest}
          initial={false}
          animate={show ? whileInView : initial}
          transition={show ? transition : INSTANT}
        />
      );
    }

    if (mountedDuringHydration && hasStart(initial) && animate !== undefined) {
      return <Base ref={setRef} {...rest} initial={false} animate={animate} transition={transition} />;
    }

    return <Base ref={setRef} {...props} />;
  });
  Wrapped.displayName = `motion.${tag}`;
  return Wrapped;
}

const cache: Record<string, unknown> = {};
export const motion = new Proxy({} as typeof framerMotion, {
  get: (_, tag: string) => (cache[tag] ??= wrap(tag)),
});
