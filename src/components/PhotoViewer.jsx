import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Credit from "./Credit.jsx";
import { holdScroll } from "../smooth.js";
import { imageProps } from "../storyblok.js";

const round = "w-12 h-12 grid place-items-center rounded-full text-white bg-black/45 hover:bg-white hover:text-black disabled:opacity-0 transition-[color,background-color,opacity]";

/** Photos filling the screen, one at a time. Swipe, or use the arrows. */
function Viewer({ photos, start, onClose }) {
  const dialog = useRef(null);
  const strip = useRef(null);
  const [at, setAt] = useState(start);

  const go = (to, behavior = "smooth") => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    strip.current.scrollTo({ left: to * strip.current.clientWidth, behavior: calm ? "instant" : behavior });
  };

  useEffect(() => {
    dialog.current.showModal();
    go(start, "instant");
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    holdScroll(true);
    // Turning a phone changes how wide each photo is.
    let shown = start;
    const follow = () => {
      shown = Math.round(strip.current.scrollLeft / strip.current.clientWidth);
      setAt(shown);
    };
    const resize = new ResizeObserver(() => go(shown, "instant"));
    resize.observe(strip.current);
    const element = strip.current;
    element.addEventListener("scrollend", follow);
    element.addEventListener("scroll", follow, { passive: true });
    return () => {
      resize.disconnect();
      document.body.style.overflow = before;
      holdScroll(false);
    };
  }, []);

  const onKeyDown = (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    go(Math.min(photos.length - 1, Math.max(0, at + step)));
  };

  return (
    <dialog ref={dialog} onClose={onClose} onKeyDown={onKeyDown} aria-label="Photos" className="viewer m-0 p-0 w-screen h-[100dvh] max-w-none max-h-none bg-black text-white font-sans">
      <ul ref={strip} data-lenis-prevent className="viewer-strip flex h-full overflow-x-auto overscroll-contain snap-x snap-mandatory">
        {photos.map((photo, i) => (
          <li key={i} className="relative flex-none w-full h-full snap-center snap-always grid place-items-center" onClick={(event) => event.target === event.currentTarget && dialog.current.close()}>
            <img {...imageProps(photo, "100vw")} loading={Math.abs(i - start) < 2 ? "eager" : "lazy"} className="max-w-full max-h-[100dvh] w-auto h-auto object-contain" />
            <Credit photo={photo} className="mb-[env(safe-area-inset-bottom)]" />
          </li>
        ))}
      </ul>
      <button autoFocus onClick={() => dialog.current.close()} aria-label="Close" className={`${round} absolute top-[max(12px,env(safe-area-inset-top))] right-[max(12px,env(safe-area-inset-right))]`}>
        <X className="w-6 h-6" />
      </button>
      {photos.length > 1 && (
        <>
          <p aria-live="polite" className="absolute top-[max(12px,env(safe-area-inset-top))] left-[max(16px,env(safe-area-inset-left))] h-12 flex items-center text-[15px] font-medium tabular-nums [text-shadow:0_1px_6px_rgb(0_0_0/0.8)]">
            {at + 1} of {photos.length}
          </p>
          <button onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous photo" className={`${round} touch:hidden absolute left-5 top-1/2 -translate-y-1/2`}><ChevronLeft className="w-6 h-6" /></button>
          <button onClick={() => go(at + 1)} disabled={at === photos.length - 1} aria-label="Next photo" className={`${round} touch:hidden absolute right-5 top-1/2 -translate-y-1/2`}><ChevronRight className="w-6 h-6" /></button>
        </>
      )}
    </dialog>
  );
}

/** `openAt(i)` shows the photos full screen; put `viewer` anywhere on the page. */
export function usePhotoViewer(photos) {
  const [start, setStart] = useState(null);
  return {
    openAt: setStart,
    viewer: start === null ? null : <Viewer photos={photos} start={start} onClose={() => setStart(null)} />,
  };
}
