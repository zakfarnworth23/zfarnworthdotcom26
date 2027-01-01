import React, { useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { COLUMN, WIDE } from "./Blocks.jsx";
import Credit from "./Credit.jsx";
import RichText from "./RichText.jsx";
import { editable, imageProps, linkUrl } from "../storyblok.js";

// The bigger design blocks. They take the whole width of the page on a laptop,
// and some reach the edges of the screen on a phone.
const EDGES = "-mx-4 sm:mx-auto max-w-[1552px]";
const big = "text-[34px] lg:text-[clamp(2.5rem,4vw,3.5rem)] leading-[1.06] font-semibold tracking-[-0.035em] text-balance";

const lines = (text) => (text || "").split("\n").map((line) => line.trim()).filter(Boolean);

// The shape to show a picture in: its own, unless that is very tall or very thin.
const shapeOf = ({ width, height }, tallest, thinnest) => (width > 0 ? Math.min(thinnest, Math.max(tallest, width / height)) : 16 / 9);

// Only the Storyblok editor marks blocks `_editable`.
const Prompt = ({ blok, children }) =>
  blok._editable ? <p className={`${WIDE} py-12 px-6 text-center bg-apple-bg text-apple-subtext`}>{children}</p> : null;

export const InShort = ({ blok }) => {
  const points = lines(blok.points);
  if (!points.length) return <Prompt blok={blok}>Add your main points, one per line</Prompt>;
  return (
    <section aria-label={blok.label || "In short"} className={`${EDGES} px-5 sm:px-10 lg:px-[60px] pt-8 sm:pt-12 lg:pt-14 pb-2 sm:pb-5 lg:pb-7 bg-[#0a3d8f] text-white lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2.7fr)] lg:gap-8`}>
      <div className="mb-7 lg:mb-0 lg:pt-2.5">
        <h2 className="text-[14px] font-semibold tracking-[0.14em] uppercase text-[#b9cdf3]">{blok.label || "In short"}</h2>
        {blok.note && <p className="mt-2 text-base text-[#dbe6fb]">{blok.note}</p>}
      </div>
      <ul>
        {points.map((point, i) => (
          <li key={i} className={`pb-5 sm:pb-7 mb-5 sm:mb-7 text-[25px] sm:text-[30px] lg:text-[34px] leading-[1.2] font-medium tracking-[-0.028em] break-words sm:text-pretty ${i < points.length - 1 ? "border-b border-white/25" : "!mb-0"}`}>
            {point}
          </li>
        ))}
      </ul>
    </section>
  );
};

/** Two pictures, one over the other, with a handle to drag between them. */
export function Compare({ blok }) {
  const [at, setAt] = useState(50);
  const frame = useRef(null);
  const before = imageProps(blok.before);
  const after = imageProps(blok.after);
  if (!before || !after) return <Prompt blok={blok}>Choose both pictures. They should be the same shape</Prompt>;

  const follow = (event) => {
    const { left, width } = frame.current.getBoundingClientRect();
    setAt(Math.min(100, Math.max(0, ((event.clientX - left) / width) * 100)));
  };
  const start = (event) => {
    // In the editor a click picks the block instead.
    if (event.button || (blok._editable && window.self !== window.top && !event.target.closest("[data-handle]"))) return;
    frame.current.setPointerCapture(event.pointerId);
    if (event.pointerType === "mouse") follow(event);
  };
  const names = [blok.before_label || "Before", blok.after_label || "After"];
  const picture = "absolute inset-0 w-full h-full object-cover";
  return (
    <figure className={WIDE}>
      <div className="-mx-4 sm:mx-0">
        <div
          ref={frame}
          onPointerDown={start}
          onPointerMove={(event) => frame.current.hasPointerCapture(event.pointerId) && follow(event)}
          onDragStart={(event) => event.preventDefault()}
          style={{ "--shape": shapeOf(before, 1.4, 2.4) }}
          className="relative aspect-[4/5] sm:aspect-[var(--shape)] overflow-hidden cursor-ew-resize select-none touch-pan-y"
        >
          <img {...before} loading="lazy" draggable={false} className={picture} />
          <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${at}%)` }}>
            <img {...after} loading="lazy" draggable={false} className={picture} />
            <Credit photo={blok.after} />
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={Math.round(at)}
            onChange={(event) => setAt(Number(event.target.value))}
            aria-label={`How much of each picture shows: ${names[0]}, then ${names[1]}`}
            aria-valuetext={`${Math.round(at)}% ${names[0]}`}
            className="peer absolute bottom-0 left-0 w-full h-px opacity-0 pointer-events-none"
          />
          <span aria-hidden="true" style={{ left: `${at}%` }} className="absolute inset-y-0 w-0.5 -ml-px bg-white pointer-events-none" />
          <span data-handle aria-hidden="true" style={{ left: `clamp(50px, ${at}%, 100% - 50px)` }} className="absolute top-1/2 w-[88px] h-14 -ml-11 -mt-7 flex items-center justify-center gap-4 rounded-full bg-white text-[#0a3d8f] shadow-[0_4px_24px_rgb(0_0_0/0.45)] peer-focus-visible:outline peer-focus-visible:outline-4 peer-focus-visible:outline-[#0066cc]">
            <ChevronRight className="w-6 h-6 rotate-180" /><ChevronRight className="w-6 h-6" />
          </span>
        </div>
      </div>
      <figcaption className="mt-4 grid grid-cols-2 sm:grid-cols-[1fr_auto_1fr] items-baseline gap-x-6 gap-y-2">
        <span className="text-xl sm:text-2xl font-semibold tracking-[-0.025em]">{names[0]}</span>
        <span className="order-last sm:order-none col-span-2 sm:col-span-1 text-base sm:text-center text-apple-subtext">{blok.caption}</span>
        <span className="text-right text-xl sm:text-2xl font-semibold tracking-[-0.025em]">{names[1]}</span>
      </figcaption>
    </figure>
  );
}

const number = "flex-none w-11 sm:w-14 text-[38px] leading-none font-light tracking-[-0.04em]";

/** Steps, opened one at a time, each with its picture beside it. */
export function Steps({ blok }) {
  const [open, setOpen] = useState(0);
  const steps = (blok.items || []).filter((step) => step.title || step.text || step.image?.filename || step._editable);
  if (!steps.length) return <Prompt blok={blok}>Add your steps</Prompt>;
  const at = Math.min(open, steps.length - 1);
  const heading = blok.heading && <h2 className={`${big} mb-7 sm:mb-9`}>{blok.heading}</h2>;

  // With no pictures there is nothing to open, so it all shows.
  if (!steps.some(({ image }) => image?.filename)) {
    return (
      <section className={COLUMN}>
        {heading}
        <ol>
          {steps.map((step, i) => (
            <li key={step._uid || i} {...editable(step)} className="flex border-t last:border-b border-apple-border py-6">
              <span aria-hidden="true" className={`${number} text-apple-blue`}>{i + 1}</span>
              <div className="min-w-0 pt-1">
                <h3 className="text-[22px] sm:text-2xl leading-[1.3] font-semibold tracking-[-0.022em]">{step.title || "Step"}</h3>
                {step.text && <p className="mt-1.5 text-[17px] sm:text-lg leading-[1.55] text-apple-subtext whitespace-pre-line">{step.text}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  // A step without a picture keeps the one before it, or else the first there is.
  const shown = steps.slice(0, at + 1).reverse().find(({ image }) => image?.filename) || steps.find(({ image }) => image?.filename);
  return (
    <section className={WIDE}>
      {heading}
      <div className="lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16 lg:items-center">
        <ol>
          {steps.map((step, i) => {
            const now = i === at;
            const picture = imageProps(step.image, "100vw");
            return (
              <li key={step._uid || i} {...editable(step)} className="relative border-t last:border-b border-apple-border">
                {now && <span aria-hidden="true" className="absolute left-0 -top-0.5 w-3/5 h-[3px] bg-apple-blue" />}
                <h3>
                  <button type="button" onClick={() => setOpen(i)} aria-expanded={now} className="group w-full min-h-[76px] py-5 flex items-center text-left">
                    <span aria-hidden="true" className={`${number} ${now ? "text-apple-blue" : "text-apple-subtext/70"}`}>{i + 1}</span>
                    <span className={`min-w-0 text-[22px] sm:text-2xl leading-[1.25] font-semibold tracking-[-0.022em] transition-colors ${now ? "" : "text-apple-subtext group-hover:text-apple-text"}`}>{step.title || "Step"}</span>
                  </button>
                </h3>
                <div hidden={!now} className="pb-6">
                  {step.text && <p className="-mt-2 pl-11 sm:pl-14 text-[17px] sm:text-lg leading-[1.55] text-apple-text/80 whitespace-pre-line">{step.text}</p>}
                  {picture && (
                    <div className="relative mt-5 lg:hidden">
                      <img {...picture} loading="lazy" className="block w-full h-auto" />
                      <Credit photo={step.image} />
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        <div style={{ aspectRatio: shapeOf(imageProps(shown.image), 1, 2) }} className="hidden lg:grid bg-apple-bg overflow-hidden">
          {steps.map((step, i) => {
            const picture = imageProps(step.image, "60vw");
            return (
              picture && (
                <div key={step._uid || i} aria-hidden={step !== shown} className={`relative col-start-1 row-start-1 min-h-0 h-full grid place-items-center transition-opacity duration-500 motion-reduce:transition-none ${step === shown ? "" : "opacity-0"}`}>
                  <img {...picture} loading="lazy" className="max-w-full max-h-full w-full h-full object-contain" />
                  <Credit photo={step.image} />
                </div>
              )
            );
          })}
        </div>
      </div>
    </section>
  );
}

export const Questions = ({ blok }) => {
  const items = (blok.items || []).filter((item) => item.question || item._editable);
  if (!items.length) return <Prompt blok={blok}>Add your questions</Prompt>;
  return (
    <section className={`${WIDE} lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-[72px]`}>
      <div className="mb-7 lg:mb-0">
        <h2 className={big}>{blok.heading || "Good question."}</h2>
        {blok.text && <p className="mt-4 text-[17px] leading-[1.5] text-apple-subtext">{blok.text}</p>}
      </div>
      <div className="border-t border-apple-text">
        {items.map((item, i) => (
          <details key={item._uid || i} {...editable(item)} open={i === 0} className="question group border-b border-apple-border">
            <summary className="flex items-center justify-between gap-5 min-h-[76px] py-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              <h3 className="min-w-0 text-[22px] sm:text-[27px] leading-[1.25] font-semibold tracking-[-0.028em] group-open:text-apple-blue break-words">{item.question || "Question"}</h3>
              <span aria-hidden="true" className="relative flex-none w-[18px] h-[18px] mr-1 before:absolute before:inset-x-0 before:top-2 before:h-0.5 before:bg-apple-blue after:absolute after:inset-y-0 after:left-2 after:w-0.5 after:bg-apple-blue group-open:after:hidden" />
            </summary>
            <div className="-mt-1 pb-7 lg:pr-20"><RichText doc={item.answer} /></div>
          </details>
        ))}
      </div>
    </section>
  );
};

const PANELS = {
  navy: { box: "bg-[#0a3d8f] text-white", soft: "text-[#dbe6fb]", label: "text-[#b9cdf3]", button: "bg-white text-[#0a3d8f] hover:bg-[#dbe6fb]" },
  black: { box: "bg-apple-feature text-white", soft: "text-[#d2d2d7]", label: "text-[#a1a1a6]", button: "bg-white text-[#1d1d1f] hover:bg-[#d2d2d7]" },
  light: { box: "bg-apple-bg", soft: "text-apple-text/80", label: "text-apple-subtext", button: "bg-apple-button text-white hover:bg-apple-buttonHover" },
};

/** A big photo with a panel of words on one side. */
export const PhotoCard = ({ blok }) => {
  const picture = imageProps(blok.image, "(min-width: 1024px) 60vw, 100vw");
  const look = PANELS[blok.colour] || PANELS.navy;
  const href = linkUrl(blok.link);
  const goes = blok.button && href && href !== "/";
  const words = blok.label || blok.heading || blok.text || goes;
  if (!picture && !words) return <Prompt blok={blok}>Choose a photo and add some words</Prompt>;
  return (
    <section className={`${EDGES} lg:grid ${!words || !picture ? "" : blok.photo === "right" ? "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : "lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"}`}>
      {picture && (
        <div className={`relative min-h-0 ${blok.photo === "right" ? "lg:order-last" : ""}`}>
          <img {...picture} loading="lazy" className="block w-full aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[520px] lg:max-h-[760px] object-cover" />
          <Credit photo={blok.image} />
        </div>
      )}
      {words && (
        <div className={`${look.box} px-5 sm:px-10 lg:px-12 py-9 sm:py-12 flex flex-col justify-center items-start`}>
          {blok.label && <p className={`mb-4 text-[14px] font-semibold tracking-[0.14em] uppercase ${look.label}`}>{blok.label}</p>}
          {blok.heading && <h2 className="text-[32px] lg:text-[clamp(2rem,3.1vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.035em] text-balance break-words max-w-full">{blok.heading}</h2>}
          {blok.text && <p className={`mt-4 sm:mt-5 text-lg sm:text-[19px] leading-[1.55] whitespace-pre-line ${look.soft}`}>{blok.text}</p>}
          {goes && (
            <a href={href} {...(href.startsWith("http") && { target: "_blank", rel: "noreferrer" })} className={`mt-7 inline-flex items-center min-h-[48px] px-6 rounded-full text-[17px] font-medium transition-colors ${look.button}`}>{blok.button}</a>
          )}
        </div>
      )}
    </section>
  );
};
