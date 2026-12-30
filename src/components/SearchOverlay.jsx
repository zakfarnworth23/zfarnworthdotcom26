import React, { useLayoutEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { latest } from "../data/posts.js";
import { holdScroll } from "../smooth.js";
import SearchResults, { Results } from "./SearchResults.jsx";

/**
 * Search over the page. It opens out in a circle from the icon that was
 * pressed, whose middle is `from`, and closes back into it.
 */
export default function SearchOverlay({ from, onClose }) {
  const dialog = useRef(null);
  const input = useRef(null);
  const [query, setQuery] = useState("");
  const [leaving, setLeaving] = useState(false);

  // Before anything else happens, as phones only show the keyboard if the box
  // is picked during the tap itself.
  useLayoutEffect(() => {
    dialog.current.showModal();
    input.current.focus();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    holdScroll(true);
    return () => {
      document.body.style.overflow = before;
      holdScroll(false);
    };
  }, []);

  const close = () => {
    if (leaving) return;
    setLeaving(true);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => dialog.current?.close(), calm ? 0 : 380);
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={(event) => {
        // Otherwise the first press only empties the box.
        if (event.key !== "Escape") return;
        event.preventDefault();
        close();
      }}
      aria-label="Search"
      data-lenis-prevent
      style={{ "--x": `${from.x}px`, "--y": `${from.y}px` }}
      className={`search-over theme-device ${leaving ? "is-leaving" : ""} safe-x m-0 p-0 w-screen h-[100dvh] max-w-none max-h-none overflow-y-auto overscroll-contain bg-apple-bg text-apple-text font-sans`}
    >
      <button onClick={close} aria-label="Close search" className="search-close fixed z-10 w-11 h-11 grid place-items-center" style={{ left: from.x - 22, top: from.y - 22 }}>
        <X className="w-[22px] h-[22px]" strokeWidth={1.7} />
      </button>
      <div className="max-w-[900px] mx-auto px-4 sm:px-10 pt-20 sm:pt-[15vh] short:pt-14 pb-16">
        <form action="/search" role="search" className="search-rise relative flex items-center gap-4 sm:gap-5" style={{ "--i": 0 }}>
          <Search aria-hidden="true" strokeWidth={1.6} className="flex-none w-7 h-7 sm:w-9 sm:h-9 text-apple-subtext" />
          <input
            ref={input}
            type="search"
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search this website"
            placeholder="Search"
            autoComplete="off"
            enterKeyHint="search"
            className="search-input flex-1 min-w-0 h-[72px] sm:h-[96px] text-[34px] sm:text-[56px] font-semibold tracking-[-0.04em] bg-transparent outline-none placeholder:text-apple-subtext/60"
          />
          <span aria-hidden="true" className="search-line absolute inset-x-0 bottom-0 h-[2px] bg-apple-blue" />
        </form>
        <SearchResults
          query={query}
          onFollow={close}
          idle={
            latest.length > 0 && (
              <>
                <p className="search-rise mt-9 sm:mt-12 text-[15px] font-medium text-apple-subtext" style={{ "--i": 1 }}>Latest</p>
                <Results items={latest.slice(0, 3)} onFollow={close} className="search-rise" />
              </>
            )
          }
        />
      </div>
    </dialog>
  );
}
