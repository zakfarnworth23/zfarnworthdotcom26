import { useEffect, useState } from "react";

/**
 * Whether something has come on screen yet, by `up` percent of the window's height.
 * True from the start for anyone who has animations switched off.
 */
export function useSeen(ref, up = 15) {
  const [seen, setSeen] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    if (seen || !ref.current) return;
    const watch = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { rootMargin: `0px 0px -${up}% 0px` });
    watch.observe(ref.current);
    return () => watch.disconnect();
  });
  return seen;
}
