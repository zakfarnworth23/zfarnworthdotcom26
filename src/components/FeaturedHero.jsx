import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { useConsent } from "../consent.js";
import { editable, formatDate, imageProps } from "../storyblok.js";

const SECONDS = 7;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Background({ slide, first }) {
  const sizes = "max(100vw, 170vh)";
  const phone = imageProps(slide.phone, sizes);
  const image = imageProps(slide.image, sizes);
  return (
    <>
      {image && (
        <picture>
          {phone && <source media="(max-width: 639.98px)" srcSet={phone.srcSet || phone.src} sizes={sizes} />}
          <img {...image} alt="" fetchpriority={first ? "high" : undefined} className="hero-picture absolute inset-0 w-full h-full object-cover" />
        </picture>
      )}
      {/* Keeps the menu and the headline readable on any picture. */}
      <div className="hero-shade absolute inset-0" />
      <div className="hero-top absolute inset-x-0 top-0" />
    </>
  );
}

// One line per slide. The current one fills up, and its end moves the slides on.
// Pressing a line goes to its slide, or to the next one if it is the current.
const Progress = ({ count, at, live, running, onDone, onPick }) => (
  <div className="flex gap-2.5 -mt-5 mb-1 sm:mb-3 short:-mb-2">
    {Array.from({ length: count }, (_, i) => (
      <button
        key={i}
        onClick={() => onPick(i === at ? (at + 1) % count : i)}
        aria-label={i === at ? "Next slide" : `Slide ${i + 1} of ${count}`}
        className={`group/line h-11 flex items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${i === at ? "w-[88px] sm:w-[110px]" : "w-9 sm:w-14"}`}
      >
        <span className="block w-full h-0.5 bg-white/40 group-hover/line:bg-white/70 transition-colors">
          {i === at && live && (
            <span
              onAnimationEnd={onDone}
              className="hero-progress block h-full bg-white"
              style={{ animationDuration: `${SECONDS}s`, animationPlayState: running ? "running" : "paused" }}
            />
          )}
        </span>
      </button>
    ))}
  </div>
);

// The opening plays whenever the home page is opened, from this site or another.
// The back button returns people to where they were, so it is left out, as are
// links to a section further down.
function arriving() {
  const [visit] = performance.getEntriesByType("navigation");
  return visit?.type !== "back_forward" && !window.location.hash && window.scrollY < 8;
}

/**
 * The opening: "waiting" for the first picture, "playing", then null. Scrolling,
 * tapping or a key press skips it. The movement itself is in src/index.css,
 * which looks for data-intro on <html>, as the menu takes part too.
 */
function useIntro(wanted, section) {
  const [intro, setIntro] = useState(() => (wanted && !calm() && arriving() ? "waiting" : null));

  useLayoutEffect(() => {
    if (intro) document.documentElement.dataset.intro = intro;
    return () => delete document.documentElement.dataset.intro;
  }, [intro]);

  useEffect(() => {
    if (intro !== "waiting") return;
    let shown = false;
    const start = () => shown && !document.hidden && setIntro("playing");
    const picture = section.current.querySelector("img");
    const loaded = () => {
      shown = true;
      start();
    };
    // The font too, so that the words don't change as they rise in.
    const pictureIn = () => (document.fonts ? document.fonts.ready.then(loaded) : loaded());
    if (!picture || picture.complete) pictureIn();
    else picture.addEventListener("load", pictureIn);
    // A slow connection should not leave the page black.
    const timer = setTimeout(loaded, 2500);
    document.addEventListener("visibilitychange", start);
    return () => {
      clearTimeout(timer);
      picture?.removeEventListener("load", pictureIn);
      document.removeEventListener("visibilitychange", start);
    };
  }, [intro]);

  useEffect(() => {
    if (!intro) return;
    const finish = () => setIntro(null);
    const timer = intro === "playing" && setTimeout(finish, 2750);
    const ways = ["pointerdown", "wheel", "touchmove", "keydown"];
    ways.forEach((way) => window.addEventListener(way, finish, { passive: true }));
    return () => {
      clearTimeout(timer);
      ways.forEach((way) => window.removeEventListener(way, finish));
    };
  }, [intro]);

  return intro;
}

// Splits a headline into words that rise in one after another.
const RisingWords = ({ text }) => {
  const words = text.trim().split(/\s+/);
  const step = Math.min(90, 700 / words.length);
  return words.map((word, i) => (
    <React.Fragment key={i}>
      {i > 0 && " "}
      <span className="intro-word">
        <span style={{ animationDelay: `${Math.round(730 + i * step)}ms` }}>{word}</span>
      </span>
    </React.Fragment>
  ));
};

/** Featured posts, filling the screen one at a time. */
export default function FeaturedHero({ slides, startPaused = false, covered = false }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !startPaused && !calm());
  const [away, setAway] = useState(false);
  const [held, setHeld] = useState(false);
  const [ready, setReady] = useState(false);
  const section = useRef(null);
  const touch = useRef(null);
  const { choice, asking } = useConsent();
  const intro = useIntro(!startPaused && !covered, section);

  const many = slides.length > 1;
  const current = index % slides.length;
  const go = (step) => setIndex((from) => (from + step + slides.length) % slides.length);

  // The other pictures wait until the first has had its turn to load.
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  // Nobody is watching while the tab is hidden or the hero is scrolled past.
  useEffect(() => {
    let visible = true;
    const update = () => setAway(!visible || document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }, { threshold: 0.3 });
    observer.observe(section.current);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  // Each slide has its own set of lines, so the keyboard's place moves with them.
  const pressed = useRef(false);
  const pick = (to) => {
    pressed.current = true;
    setIndex(to);
  };
  useEffect(() => {
    if (!pressed.current) return;
    pressed.current = false;
    section.current.querySelectorAll(".hero-words.is-current button")[current]?.focus({ preventScroll: true });
  }, [current]);

  const swipe = {
    onTouchCancel: () => setHeld(false),
    onTouchStart: ({ touches }) => {
      setHeld(true);
      touch.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
    },
    onTouchEnd: ({ changedTouches }) => {
      setHeld(false);
      if (!touch.current || !many) return;
      const x = changedTouches[0].clientX - touch.current.x;
      const y = changedTouches[0].clientY - touch.current.y;
      if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.5) go(x < 0 ? 1 : -1);
    },
  };

  return (
    <section
      ref={section}
      {...swipe}
      aria-roledescription={many ? "carousel" : undefined}
      aria-label="Featured"
      className="hero-full relative -mt-11 overflow-hidden bg-black text-white"
    >
      <h1 className="sr-only">Zak Farnworth</h1>

      {slides.map((slide, i) => (
        <div
          key={slide.key}
          aria-hidden="true"
          className={`hero-slide absolute inset-0 ${i === current ? "is-current" : ""}`}
        >
          {(i === 0 || ready || i === current) && <Background slide={slide} first={i === 0} />}
        </div>
      ))}

      <div
        className={`safe-x absolute inset-x-0 bottom-0 ${choice && !asking ? "" : "hero-lifted"}`}
      >
        {/* On computers, clear of a Dock or taskbar lying over the window. The
            cookie notice already leaves that room while it is showing. */}
        <div className={`max-w-[1680px] mx-auto px-6 sm:px-10 lg:px-16 pb-8 short:pb-5 ${choice && !asking ? "sm:pb-14 lg:pb-[92px]" : "sm:pb-7"} lg:flex lg:items-end lg:justify-between lg:gap-12`}>
          <div
            className="min-w-0 lg:max-w-[62%]"
            onPointerOver={({ pointerType, target }) => pointerType === "mouse" && setHeld(Boolean(target.closest("a")))}
            onPointerLeave={({ pointerType }) => pointerType === "mouse" && setHeld(false)}
          >
            {/* All headlines share one space, so the layout never jumps. */}
            <div className="grid" aria-live={playing ? "off" : "polite"}>
              {slides.map((slide, i) => {
                const external = !slide.href.startsWith("/") && { target: "_blank", rel: "noreferrer" };
                return (
                  <div
                    key={slide.key}
                    {...editable(slide.blok)}
                    role={many ? "group" : undefined}
                    aria-roledescription={many ? "slide" : undefined}
                    aria-label={many ? `${i + 1} of ${slides.length}` : undefined}
                    className={`hero-words col-start-1 row-start-1 self-end ${i === current ? "is-current" : ""}`}
                  >
                    {many && (
                      <Progress count={slides.length} at={i} running={playing && !away && !intro && !held && !covered} live={i === current} onDone={() => go(1)} onPick={pick} />
                    )}
                    <p className="mb-3 sm:mb-4 short:mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                      <span className="text-[13px] font-medium uppercase tracking-[0.2em]">{slide.kind}</span>
                      {slide.date && <time dateTime={slide.date.slice(0, 10)} className="text-white/85">{formatDate(slide.date)}</time>}
                    </p>
                    <h2 className="text-[34px] sm:text-[clamp(2.375rem,3.7vw,4.25rem)] short:text-[28px] leading-[1.14] font-[250] tracking-[-0.002em] text-pretty break-words line-clamp-4 short:line-clamp-2">
                      {intro && i === current ? <RisingWords text={slide.title} /> : slide.title}
                    </h2>
                    {slide.summary && (
                      <p className="mt-3 sm:mt-5 short:hidden max-w-[640px] text-[17px] sm:text-[19px] leading-[1.45] text-white/90 line-clamp-2 text-pretty">
                        {slide.summary}
                      </p>
                    )}
                    <a
                      href={slide.href}
                      {...external}
                      aria-label={`${slide.action}: ${slide.title}`}
                      className={`group ${slide.summary ? "mt-5 sm:mt-8" : "mt-2 sm:mt-3"} short:mt-1 inline-flex items-center gap-3 min-h-[44px] text-[15px] uppercase tracking-[0.04em] hover:underline underline-offset-8`}
                    >
                      {slide.action}
                      <ChevronRight className="w-[18px] h-[18px] motion-safe:group-hover:translate-x-1 transition-transform" strokeWidth={1.5} />
                    </a>
                  </div>
                );
              })}
            </div>
          </div>

          {many && (
            // Only for keyboards and screen readers. Others hold the slides by
            // resting on the link, or with a finger.
            <button onClick={() => setPlaying((on) => !on)} className="sr-only focus-visible:not-sr-only focus-visible:px-4 focus-visible:py-3 focus-visible:text-[15px] focus-visible:font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
              {playing ? "Pause slides" : "Play slides"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
