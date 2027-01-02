import React, { useEffect, useRef, useState } from "react";
import { EDGES, panelLook, Prompt } from "./Features.jsx";
import { editable } from "../storyblok.js";

/** "£1,200 a year" as its parts, or null if there is no number in it. */
function read(text) {
  const [, front, digits, back] = String(text || "").match(/^([^\d]*)(\d[\d,]*(?:\.\d+)?)([\s\S]*)$/) || [];
  return digits ? { front, back, value: Number(digits.replaceAll(",", "")), commas: digits.includes(","), places: digits.split(".")[1]?.length || 0 } : null;
}

const write = ({ front, back, commas, places }, value) =>
  front + value.toLocaleString("en-GB", { useGrouping: commas, minimumFractionDigits: places, maximumFractionDigits: places }) + back;

// Whether something has come on screen yet. True from the start for anyone who has
// animations switched off.
function useSeen(ref) {
  const [seen, setSeen] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    if (seen) return;
    const watch = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { rootMargin: "0px 0px -15% 0px" });
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, [seen]);
  return seen;
}

/** Counts up, or down, from what it was `before`. */
function Count({ text, before, delay }) {
  const ref = useRef(null);
  const seen = useSeen(ref);
  const end = read(text);
  const start = read(before)?.value ?? 0;
  const [done, setDone] = useState(() => (seen || !end ? 1 : 0));
  useEffect(() => {
    if (!seen || done) return;
    let frame;
    let began;
    const step = (time) => {
      began ??= time + delay;
      const part = Math.max(0, Math.min(1, (time - began) / 1900));
      // Quick to begin with, then settling.
      setDone(1 - (1 - part) ** 4);
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [seen]);
  const moving = end && done < 1;
  // The finished number holds the space, and is the one read out.
  return (
    <span ref={ref} className="relative inline-block">
      <span className={moving ? "opacity-0" : ""}>{text}</span>
      {moving && <span aria-hidden="true" className="absolute inset-0 whitespace-nowrap">{write(end, start + (end.value - start) * done)}</span>}
    </span>
  );
}

/** Each digit rolls round to its place, or rises into it. The motion is in src/index.css. */
function Digits({ text, roll, delay }) {
  const ref = useRef(null);
  const seen = useSeen(ref);
  return (
    <span ref={ref} className={`number-digits relative inline-block whitespace-nowrap ${seen ? "is-seen" : ""}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {[...text].map((letter, i) => {
          const turns = roll && /\d/.test(letter) ? [...Array(11 + Number(letter)).keys()] : null;
          return (
            <span key={i} className={`number-slot ${/[,;]/.test(letter) ? "has-tail" : ""} ${turns ? "is-rolling" : ""}`} style={{ "--wait": `${delay + i * 90}ms`, "--time": `${roll ? 1500 + i * 130 : 800}ms`, "--turns": turns?.length - 1 || 0 }}>
              <span className={turns ? "invisible" : "number-rise"}>{letter === " " ? "\u00a0" : letter}</span>
              {turns && <span className="number-strip">{turns.map((turn) => <span key={turn}>{turn % 10}</span>)}</span>}
            </span>
          );
        })}
      </span>
    </span>
  );
}

/** Sharpens from a blur. */
function Focus({ text, delay }) {
  const ref = useRef(null);
  const seen = useSeen(ref);
  return <span ref={ref} style={{ transitionDelay: `${delay}ms` }} className={`number-focus inline-block ${seen ? "is-seen" : ""}`}>{text}</span>;
}

// Each way a number can arrive, as chosen in Storyblok.
const WAYS = {
  count: Count,
  roll: (props) => <Digits {...props} roll />,
  rise: Digits,
  focus: Focus,
  none: ({ text }) => text,
};

// Digits have a little room before them, which the margin takes off to line them up
// with the words.
function Figure({ item, way, at = 0 }) {
  const Way = WAYS[way] || Count;
  return <span className="inline-block -ml-[0.05em] tabular-nums"><Way text={item.value.trim()} before={item.before} delay={at * 140} /></span>;
}

const Was = ({ children, className }) => (children ? <span className={`block font-normal ${className}`}>Was {children}</span> : null);

/** A few numbers on a panel: the first enormous, and any others in a row below. */
export default function Numbers({ blok }) {
  const items = (blok.items || []).filter(({ value }) => value?.trim());
  if (!items.length) return <Prompt blok={blok}>Add your first number</Prompt>;
  const panel = panelLook(blok.colour || "navy", blok.own_colour);
  const [lead, ...others] = items;
  const way = blok.animation || "count";
  const longest = Math.max(3, ...others.map(({ value }) => value.trim().length));
  const columns = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[others.length] || "sm:grid-cols-2 lg:grid-cols-3";
  return (
    // In the editor, choosing another animation plays it.
    <section key={way} aria-label={blok.heading || "In numbers"} style={panel.style} className={`${EDGES} px-5 sm:px-10 lg:px-[60px] pt-10 sm:pt-14 lg:pt-16 pb-9 sm:pb-12 lg:pb-14 ${panel.className || ""}`}>
      {blok.heading && <h2 className="text-[23px] sm:text-[27px] leading-[1.2] font-semibold tracking-[-0.022em] text-balance">{blok.heading}</h2>}
      <div className={`numbers-lead ${blok.heading ? "mt-5 sm:mt-6" : ""}`} {...editable(lead)}>
        {/* As big as fits on one line. */}
        <p className="font-semibold leading-[0.92] tracking-[-0.06em] whitespace-nowrap" style={{ fontSize: `min(${Math.round(150 / Math.max(3, lead.value.trim().length))}cqi, clamp(7rem, 22cqi, 17rem))` }}>
          <Figure item={lead} way={way} />
        </p>
        {(lead.label || lead.before) && (
          <p className="mt-4 sm:mt-6 max-w-[640px] text-[23px] sm:text-[30px] leading-[1.2] font-medium tracking-[-0.022em] text-balance break-words">
            {lead.label}
            <Was className="mt-1.5 text-[17px] sm:text-[19px] tracking-normal">{lead.before}</Was>
          </p>
        )}
      </div>
      {others.length > 0 && (
        <ul className={`mt-10 sm:mt-14 grid gap-x-8 lg:gap-x-12 gap-y-7 sm:gap-y-10 ${columns}`}>
          {others.map((item, i) => (
            <li key={item._uid} className="numbers-other relative pt-5 sm:pt-6 before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-current before:opacity-30" {...editable(item)}>
              <p className="leading-none font-semibold tracking-[-0.05em] whitespace-nowrap" style={{ fontSize: `min(${Math.round(160 / longest)}cqi, clamp(3.25rem, 5.6vw, 4.5rem))` }}><Figure item={item} way={way} at={i + 1} /></p>
              {(item.label || item.before) && (
                <p className="mt-2.5 sm:mt-3 text-[17px] sm:text-[19px] leading-[1.35] break-words">
                  {item.label}
                  <Was className="mt-0.5 text-[15px] sm:text-base">{item.before}</Was>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
