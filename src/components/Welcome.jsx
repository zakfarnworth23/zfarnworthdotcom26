import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
import { holdScroll } from "../smooth.js";
import { editable, imageProps, linkUrl } from "../storyblok.js";
import { welcomeSeen } from "../welcome.js";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** What the welcome screen looks like. The editor shows it by itself. */
export function WelcomeView({ welcome, onExplore, onFollow }) {
  const picture = imageProps(welcome.image, "max(100vw, 170vh)");
  const phone = imageProps(welcome.image_phone, "max(100vw, 60vh)");
  // Storyblok sends an empty link as one with no address.
  const { cached_url: page, url } = welcome.link || {};
  const href = (page || url) && linkUrl(welcome.link);
  return (
    <div {...editable(welcome)} className="welcome-view safe-x relative isolate min-h-full flex flex-col items-center text-center text-white bg-gradient-to-t from-[#052250] to-[#0a3d8f]">
      {(picture || phone) && (
        <picture>
          {phone && <source media="(max-width: 639.98px)" srcSet={phone.srcSet || phone.src} sizes={phone.sizes} />}
          <img {...(picture || phone)} alt="" fetchpriority="high" className="welcome-picture absolute inset-0 -z-20 w-full h-full object-cover" />
        </picture>
      )}
      <div aria-hidden="true" className={`absolute inset-0 -z-10 ${picture || phone ? "welcome-shade" : ""}`} />
      <div className="flex-1 w-full px-6 pt-16 pb-8 short:pt-8 short:pb-3 flex flex-col items-center justify-center">
        {welcome.label && <p className="welcome-in mb-5 short:mb-2 text-[13px] font-medium uppercase tracking-[0.2em]">{welcome.label}</p>}
        <h2 className="welcome-in max-w-full text-[clamp(3.25rem,15.5vw,6rem)] sm:text-[clamp(5rem,9.4vw,10rem)] short:text-[3.25rem] leading-[0.98] font-semibold tracking-[-0.055em] text-balance break-words" style={{ animationDelay: "120ms" }}>{welcome.heading}</h2>
        {welcome.text && <p className="welcome-in mt-6 sm:mt-8 short:mt-3 max-w-[30em] text-[20px] sm:text-[clamp(1.375rem,1.9vw,1.875rem)] short:text-[17px] leading-[1.4] text-white/90 text-balance whitespace-pre-line" style={{ animationDelay: "260ms" }}>{welcome.text}</p>}
        {href && welcome.button && (
          <a href={href} onClick={onFollow} {...(href.startsWith("http") && { target: "_blank", rel: "noreferrer" })} className="welcome-in mt-8 short:mt-4 inline-flex items-center px-8 min-h-[52px] short:min-h-[44px] rounded-full text-[17px] font-medium text-[#1d1d1f] bg-white hover:bg-white/85 transition-colors" style={{ animationDelay: "400ms" }}>
            {welcome.button}
          </a>
        )}
      </div>
      <button onClick={onExplore} className="welcome-in group flex-none mb-[calc(1.5rem+env(safe-area-inset-bottom))] short:mb-3 px-6 py-2 text-[15px] font-medium outline-none" style={{ animationDelay: "560ms" }}>
        Explore
        <span className="mt-3 short:mt-1.5 mx-auto w-11 h-11 short:w-9 short:h-9 grid place-items-center rounded-full border border-white group-hover:bg-white group-hover:text-black group-focus-visible:ring-2 group-focus-visible:ring-white group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-black transition-colors">
          <ChevronDown aria-hidden="true" className="w-5 h-5" strokeWidth={1.6} />
        </span>
      </button>
    </div>
  );
}

/**
 * The welcome screen over the home page. Explore, scrolling, swiping up or a key
 * slides it away, and the page behind can't be used until then.
 */
export default function Welcome({ welcome, onLeave, onDone }) {
  const [leaving, setLeaving] = useState(false);
  const screen = useRef(null);
  const leave = () => {
    welcomeSeen(welcome);
    setLeaving(true);
    onLeave();
  };

  useLayoutEffect(() => {
    const behind = document.getElementById("root");
    behind.inert = true;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    holdScroll(true);
    screen.current.focus({ preventScroll: true });
    return () => {
      behind.inert = false;
      document.body.style.overflow = overflow;
      holdScroll(false);
    };
  }, []);

  useEffect(() => {
    if (leaving) {
      const timer = setTimeout(onDone, calm() ? 0 : 1000);
      return () => clearTimeout(timer);
    }
    let startY = null;
    // Words too long for the screen scroll first.
    const atEnd = () => screen.current.scrollTop + screen.current.clientHeight >= screen.current.scrollHeight - 2;
    const listen = {
      wheel: ({ deltaY }) => deltaY > 4 && atEnd() && leave(),
      touchstart: ({ touches }) => (startY = atEnd() ? touches[0].clientY : null),
      touchmove: ({ touches }) => startY !== null && startY - touches[0].clientY > 40 && leave(),
      keydown: ({ key, target }) => {
        const onControl = target.closest?.("a, button");
        if (["Escape", "ArrowDown", "PageDown"].includes(key) || (!onControl && ["Enter", " "].includes(key))) leave();
      },
    };
    Object.entries(listen).forEach(([name, act]) => window.addEventListener(name, act, { passive: true }));
    return () => Object.entries(listen).forEach(([name, act]) => window.removeEventListener(name, act));
  }, [leaving]);

  return createPortal(
    <div ref={screen} tabIndex={-1} role="dialog" aria-modal="true" aria-label={welcome.heading} className={`welcome fixed inset-0 z-[100] overflow-y-auto font-sans outline-none ${leaving ? "is-leaving" : ""}`}>
      <WelcomeView welcome={welcome} onExplore={leave} onFollow={() => welcomeSeen(welcome)} />
    </div>,
    document.body
  );
}
