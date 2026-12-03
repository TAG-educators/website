'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';

// Next 13 keeps visited pages in the browser and reuses them when navigating,
// so admin changes only showed after a manual refresh. This reloads the page's
// data after each navigation, and when the visitor returns to a tab left open.
const TAB_AWAY_MS = 60_000;

export function FreshData() {
  const router = useRouter();
  const pathname = usePathname();
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false; // the first load is already fresh
      return;
    }
    router.refresh();
  }, [pathname, router]);

  useEffect(() => {
    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now();
      } else if (hiddenAt && Date.now() - hiddenAt > TAB_AWAY_MS) {
        router.refresh();
      }
    };
    // Back/forward can restore a page from the browser's memory without reloading it.
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) router.refresh();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [router]);

  return null;
}
