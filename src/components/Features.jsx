import React, { useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { COLUMN, WIDE } from "./Blocks.jsx";
import Credit from "./Credit.jsx";
import RichText from "./RichText.jsx";
import { buttonOn, chosen, COLOURS, inkOn } from "../colours.js";
import { useSeen } from "../seen.js";
import { editable, imageProps, linkUrl } from "../storyblok.js";

// The bigger design blocks. They take the whole width of the page on a laptop,
// and some reach the edges of the screen on a phone.
export const EDGES = "-mx-4 sm:mx-auto max-w-[1552px]";
const big = "text-[34px] lg:text-[clamp(2.5rem,4vw,3.5rem)] leading-[1.06] font-semibold tracking-[-0.035em] text-balance";

const lines = (text) => (text || "").split("\n").map((line) => line.trim()).filter(Boolean);

// The shape to show a picture in: its own, unless that is very tall or very thin.
const shapeOf = ({ width, height }, tallest, thinnest) => (width > 0 ? Math.min(thinnest, Math.max(tallest, width / height)) : 16 / 9);

// Only the Storyblok editor marks blocks `_editable`.
export const Prompt = ({ blok, children }) =>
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

// The name of one of the pictures, which goes once there is no room for it.
const Name = ({ shown, className, children }) => (
  <span aria-hidden="true" className={`absolute px-3.5 sm:px-4 py-2 sm:py-2.5 bg-black/80 text-white text-[15px] sm:text-[17px] leading-tight font-semibold pointer-events-none transition-opacity duration-300 ${shown ? "" : "opacity-0"} ${className}`}>{children}</span>
);

/** Two pictures, one over the other, with a handle to drag between them. */
export function Compare({ blok }) {
  const frame = useRef(null);
  const seen = useSeen(frame, 35);
  // Opens on the first picture, then glides to the middle to show that it moves.
  const [at, setAt] = useState(seen ? 50 : 100);
  const gliding = useRef(0);
  const stop = () => cancelAnimationFrame(gliding.current);
  useEffect(() => {
    if (!seen || at !== 100) return;
    let began;
    const step = (time) => {
      began ??= time + 250;
      const done = Math.min(1, Math.max(0, (time - began) / 1500));
      setAt(100 - 50 * (1 - (1 - done) ** 4));
      if (done < 1) gliding.current = requestAnimationFrame(step);
    };
    gliding.current = requestAnimationFrame(step);
    return stop;
  }, [seen]);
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
    stop();
    frame.current.setPointerCapture(event.pointerId);
    if (event.pointerType === "mouse") follow(event);
  };
  const names = [blok.before_label || "Before", blok.after_label || "After"];
  const picture = "absolute inset-0 w-full h-full object-cover";
  return (
    <figure className={WIDE}>
      {/* In line with the words of the post, and the same size. */}
      {(blok.heading || blok.text) && (
        <div className={`${COLUMN} mb-6 sm:mb-8`}>
          {blok.heading && <h2 className="text-[26px] sm:text-[34px] leading-[1.15] font-semibold tracking-[-0.025em] text-balance">{blok.heading}</h2>}
          {blok.text && <div className={`prose ${blok.heading ? "mt-4 sm:mt-5" : ""}`}><p className="whitespace-pre-line">{blok.text}</p></div>}
        </div>
      )}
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
          <Name shown={at > 22} className="left-0 bottom-0">{names[0]}</Name>
          <Name shown={at < 78} className={`right-0 ${blok.after.source || blok.after.copyright ? "bottom-8" : "bottom-0"}`}>{names[1]}</Name>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={Math.round(at)}
            onChange={(event) => {
              stop();
              setAt(Number(event.target.value));
            }}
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
      {blok.caption && <figcaption className="mt-4 text-[15px] sm:text-base text-apple-subtext">{blok.caption}</figcaption>}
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

// The light grey panel goes dark with the rest of the page in dark mode.
const DIM = "bg-[#ececf0] text-[#1d1d1f] dark:bg-[#1d1d1f] dark:text-white";
export function panelLook(name, own) {
  const colour = chosen(name, own) || COLOURS.navy;
  return name === "grey" ? { colour, className: DIM } : { colour, style: { background: colour, color: inkOn(colour) } };
}

const Arrow = ({ className }) => <ChevronRight aria-hidden="true" strokeWidth={2.8} className={`inline-block flex-none w-[1.05em] h-[1.05em] ${className}`} />;

/** A photo cut to a wide rectangle, around the faces in it unless it has a focus point of its own. */
function rectangle(asset, sizes) {
  const props = imageProps(asset, sizes);
  if (!props?.srcSet || asset.focus) return props;
  const at = (width) => `${asset.filename}/m/${width}x${Math.round(width / 1.5)}/smart/filters:quality(80)`;
  return { ...props, src: at(900), srcSet: [480, 900, 1380].map((width) => `${at(width)} ${width}w`).join(", "), width: 900, height: 600 };
}

/**
 * A photo and a panel of words, as wide as the text around it. The panel is a
 * step bigger than the photo: below it on a phone, and beside it elsewhere.
 */
export const PhotoCard = ({ blok }) => {
  const picture = rectangle(blok.image, "(min-width: 640px) 460px, 90vw");
  if (!picture || !blok.heading) return <Prompt blok={blok}>Choose a photo and add a heading</Prompt>;
  const { colour, ...panel } = panelLook(blok.colour, blok.own_colour);
  const button = buttonOn(colour, chosen(blok.button_colour, blok.own_button_colour));
  const right = blok.photo === "right";
  const href = linkUrl(blok.link);
  const to = href && href !== "/" && { href, ...(href.startsWith("http") && { target: "_blank", rel: "noreferrer" }) };
  return (
    <section className={`${COLUMN} sm:grid ${right ? "sm:grid-cols-[minmax(0,42fr)_minmax(0,58fr)]" : "sm:grid-cols-[minmax(0,58fr)_minmax(0,42fr)]"}`}>
      <div className={`relative w-[90%] sm:w-auto sm:mb-8 ${right ? "ml-[10%] sm:ml-0 sm:order-last" : ""}`}>
        <div className="aspect-[3/2]" />
        <img {...picture} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
        <Credit photo={blok.image} />
      </div>
      <div style={panel.style} className={`${panel.className || ""} px-6 sm:px-8 pt-7 sm:pt-8 pb-8 sm:pb-9 flex flex-col justify-center items-start min-w-0`}>
        <h2 className="max-w-full text-[25px] sm:text-[27px] leading-[1.2] font-bold tracking-[-0.022em] break-words">
          {to ? <a {...to} className="hover:underline decoration-2 underline-offset-4">{blok.heading}<Arrow className="ml-1.5 -mt-1" /></a> : blok.heading}
        </h2>
        {blok.text && <p className="mt-2.5 text-[17px] sm:text-lg leading-[1.5] whitespace-pre-line">{blok.text}</p>}
        {to && blok.button && (
          <a {...to} style={{ background: button, color: inkOn(button) }} className="mt-5 inline-flex items-center gap-4 min-h-[52px] px-6 py-2 rounded-full text-[17px] leading-tight font-bold hover:opacity-90 transition-opacity">{blok.button}<Arrow /></a>
        )}
      </div>
    </section>
  );
};

/** A quote on a panel, with its marks large and faint behind the words. */
export const BigQuote = ({ blok }) => {
  const panel = panelLook(blok.colour || "grey", blok.own_colour);
  return (
    <figure style={panel.style} className={`${COLUMN} relative isolate overflow-hidden px-6 sm:px-14 pt-16 sm:pt-20 pb-12 sm:pb-16 text-center ${panel.className || ""}`}>
      <svg viewBox="0 0 210 130" aria-hidden="true" className="absolute -z-10 -left-3 sm:-left-4 -top-px w-[190px] sm:w-[250px] fill-current opacity-[0.15]">
        {[0, 108].map((x) => <path key={x} transform={`translate(${x})`} d="M43 42c24 0 43 18 43 43s-19 43-43 43S0 109 0 82C0 46 20 14 52-4l30 0C60 10 46 25 42 42z" />)}
      </svg>
      <blockquote className="text-[29px] sm:text-[38px] leading-[1.14] font-bold tracking-[-0.03em] text-balance break-words">{blok.text}</blockquote>
      {blok.by && <figcaption className="mt-4 sm:mt-5 text-[17px] sm:text-lg leading-[1.5] text-balance">{blok.by}</figcaption>}
    </figure>
  );
};
