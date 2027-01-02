import React, { useEffect, useRef, useState } from "react";
import { EDGES, panelLook, Prompt } from "./Features.jsx";
import { editable } from "../storyblok.js";

const TIME = 1900;

/** "£1,200 a year" as its parts, or null if there is no number in it. */
function read(text) {
  const [, front, digits, back] = String(text || "").match(/^([^\d]*)(\d[\d,]*(?:\.\d+)?)([\s\S]*)$/) || [];
  return digits ? { front, back, value: Number(digits.replaceAll(",", "")), commas: digits.includes(","), places: digits.split(".")[1]?.length || 0 } : null;
}

const write = ({ front, back, commas, places }, value) =>
  front + value.toLocaleString("en-GB", { useGrouping: commas, minimumFractionDigits: places, maximumFractionDigits: places }) + back;

/** A number that counts up, or down, from what it was `before` once it is on screen. */
function Counting({ text, before, still }) {
  const ref = useRef(null);
  const end = read(text);
  const start = read(before)?.value ?? 0;
  const [now, setNow] = useState(null);
  useEffect(() => {
    if (!end || still || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setNow(null);
    setNow(start);
    let frame;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        let began;
        const step = (time) => {
          began ??= time;
          const done = Math.min(1, (time - began) / TIME);
          // Quick to begin with, then settling.
          setNow(done < 1 ? start + (end.value - start) * (1 - (1 - done) ** 4) : null);
          if (done < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { rootMargin: "0px 0px -15% 0px" }
    );
    watch.observe(ref.current);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [text, before, still]);
  // The finished number holds the space, and is the one read out. Digits have a
  // little room before them, which the margin takes off to line them up.
  return (
    <span ref={ref} className="relative inline-block -ml-[0.05em] tabular-nums">
      <span className={now === null ? "" : "opacity-0"}>{text}</span>
      {now !== null && <span aria-hidden="true" className="absolute inset-0 whitespace-nowrap">{write(end, now)}</span>}
    </span>
  );
}

const Was = ({ children, className }) => (children ? <span className={`block font-normal ${className}`}>Was {children}</span> : null);

/** A few numbers on a panel: the first enormous, and any others in a row below. */
export default function Numbers({ blok }) {
  const items = (blok.items || []).filter(({ value }) => value?.trim());
  if (!items.length) return <Prompt blok={blok}>Add your first number</Prompt>;
  const panel = panelLook(blok.colour || "navy", blok.own_colour);
  const [lead, ...others] = items;
  const still = Boolean(blok._editable);
  const columns = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[others.length] || "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <section aria-label={blok.heading || "In numbers"} style={panel.style} className={`${EDGES} px-5 sm:px-10 lg:px-[60px] pt-10 sm:pt-14 lg:pt-16 pb-9 sm:pb-12 lg:pb-14 ${panel.className || ""}`}>
      {blok.heading && <h2 className="text-[23px] sm:text-[27px] leading-[1.2] font-semibold tracking-[-0.022em] text-balance">{blok.heading}</h2>}
      <div className={`numbers-lead ${blok.heading ? "mt-5 sm:mt-6" : ""}`} {...editable(lead)}>
        {/* As big as fits on one line. */}
        <p className="font-semibold leading-[0.92] tracking-[-0.06em] whitespace-nowrap" style={{ fontSize: `min(${Math.round(150 / Math.max(3, lead.value.trim().length))}cqi, clamp(7rem, 22cqi, 17rem))` }}>
          <Counting text={lead.value.trim()} before={lead.before} still={still} />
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
          {others.map((item) => (
            <li key={item._uid} className="relative pt-5 sm:pt-6 before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-current before:opacity-30" {...editable(item)}>
              <p className="text-[52px] sm:text-[56px] lg:text-[72px] leading-none font-semibold tracking-[-0.05em] break-words"><Counting text={item.value.trim()} before={item.before} still={still} /></p>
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
