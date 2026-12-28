import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

const SEEN = "opening-seen";
const WORD = "digital";
const SYMBOLS = "01<>/{}[]#$%&*+=?";
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Shown once per visit. */
export function openingWanted() {
  try {
    return !sessionStorage.getItem(SEEN);
  } catch {
    return true;
  }
}

// Symbols that settle into the word, one letter at a time.
function Decoding() {
  const [text, setText] = useState(() => (calm() ? WORD : ""));
  useEffect(() => {
    if (calm()) return;
    let timer;
    let gone = false;
    const run = () => {
      if (gone) return;
      const start = Date.now();
      timer = setInterval(() => {
        const settled = Math.max(0, Math.floor((Date.now() - start - 450) / 140));
        setText(
          [...WORD].map((letter, i) => (i < settled ? letter : SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)])).join("")
        );
        if (settled >= WORD.length) clearInterval(timer);
      }, 55);
    };
    // The font first, so that the line keeps its width, but not for long.
    Promise.race([document.fonts?.ready, new Promise((done) => setTimeout(done, 1200))]).then(run);
    return () => {
      gone = true;
      clearInterval(timer);
    };
  }, []);
  return (
    <span className="digital">
      {text || <span className="invisible">{WORD}</span>}
      <span className="digital-cursor" />
    </span>
  );
}

/**
 * The full-screen opening. Explore, scrolling, swiping up or a key slides it
 * away. `page` is the element behind it, which can't be used until then.
 */
export default function Opening({ page, onDone }) {
  const [leaving, setLeaving] = useState(false);
  const screen = useRef(null);
  const leave = () => setLeaving(true);

  useLayoutEffect(() => {
    const behind = page.current;
    behind.inert = true;
    const { overflow, backgroundColor } = document.body.style;
    document.body.style.overflow = "hidden";
    // Phones colour the strip around the clock from these.
    document.body.style.backgroundColor = "#000";
    screen.current.focus({ preventScroll: true });
    return () => {
      behind.inert = false;
      document.body.style.overflow = overflow;
      document.body.style.backgroundColor = backgroundColor;
    };
  }, []);

  useEffect(() => {
    let startY = null;
    const onWheel = ({ deltaY }) => deltaY > 4 && leave();
    const onStart = ({ touches }) => (startY = touches[0].clientY);
    const onMove = ({ touches }) => startY !== null && startY - touches[0].clientY > 30 && leave();
    const onKey = ({ key }) => ["Enter", " ", "Escape", "ArrowDown", "PageDown", "End"].includes(key) && leave();
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!leaving) return;
    try {
      sessionStorage.setItem(SEEN, "1");
    } catch {
      // Storage is switched off: it shows again on the next visit to the page.
    }
    const timer = setTimeout(onDone, calm() ? 0 : 1020);
    return () => clearTimeout(timer);
  }, [leaving]);

  return (
    <div
      ref={screen}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="The digital home of Zak Farnworth. Under renovation until 31 December."
      className={`renovation opening safe-x fixed inset-0 z-[100] flex flex-col items-center justify-center text-center text-white outline-none ${leaving ? "is-leaving" : ""}`}
    >
      <div aria-hidden="true" className="px-6 pb-20 short:pb-16">
        <div className="opening-in mx-auto w-[104px] h-[104px] md:w-[132px] md:h-[132px] short:hidden grid place-items-center border-[1.5px] border-white">
          <span className="pr-1 text-[48px] md:text-[62px] leading-none font-semibold tracking-[-0.07em]">ZF</span>
        </div>
        <p className="opening-in mt-9 short:mt-0 text-[clamp(1.75rem,8.7vw,2.125rem)] md:text-[clamp(2.25rem,3.7vw,3.5rem)] leading-[1.16] font-light text-balance" style={{ animationDelay: "100ms" }}>
          The <Decoding /> home of&nbsp;Zak&nbsp;Farnworth
        </p>
        <p className="opening-in mt-5 text-[clamp(0.625rem,3.05vw,0.75rem)] md:text-[13px] leading-relaxed font-medium uppercase tracking-[0.18em]" style={{ animationDelay: "1700ms" }}>
          Under renovation until 31&nbsp;December
        </p>
      </div>
      <button
        onClick={leave}
        className="opening-in group absolute left-1/2 -translate-x-1/2 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] short:bottom-3 px-6 py-2 text-[15px] font-medium outline-none"
      >
        Explore
        <span className="mt-3 short:mt-1.5 mx-auto w-10 h-10 grid place-items-center rounded-full border border-white group-hover:bg-white group-hover:text-black group-focus-visible:ring-2 group-focus-visible:ring-white group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-black transition-colors">
          <ChevronDown className="w-[18px] h-[18px]" strokeWidth={1.6} />
        </span>
      </button>
    </div>
  );
}
