import React from "react";
import { ChevronDown } from "lucide-react";
import { COLUMN, WIDE } from "./Blocks.jsx";
import { comingSoon } from "../storyblok.js";

/** Above a post's title: which part it is, and the way to the others. */
export const SeriesStrip = ({ name, parts, at }) => (
  <p className={`${WIDE} mb-6 sm:mb-9 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 bg-apple-bg text-[15px] sm:text-base`}>
    <span><strong className="font-semibold">Part {at + 1}{parts.length > 1 && ` of ${parts.length}`}</strong><span className="ml-3 text-apple-subtext">{name}</span></span>
    {parts.length > 1 && (
      <a href="#series" className="inline-flex items-center gap-1 min-h-[32px] font-medium text-apple-blue hover:underline underline-offset-4">See all parts<ChevronDown aria-hidden="true" className="w-4 h-4" /></a>
    )}
  </p>
);

/** Under the last part of a series: every part of it. NextTime.jsx is under the others. */
export function SeriesParts({ name, parts, at }) {
  return (
    <section id="series" aria-label={`${name}, all parts`} className={`${COLUMN} scroll-mt-20 mt-14 sm:mt-20 px-5 sm:px-10 py-9 sm:py-12 bg-apple-bg`}>
      <h2 className="text-[28px] sm:text-[36px] leading-[1.1] font-semibold tracking-[-0.035em]">In this series.</h2>
      <ol className="mt-5 sm:mt-7 border-b border-apple-border">
        {parts.map((part, i) => {
          const here = i === at;
          const label = here ? "You’re here" : comingSoon(part.opens) || (part.draft ? "Draft" : "Read");
          const row = (
            <>
              <span className="tabular-nums text-apple-subtext">{i + 1}</span>
              <span className={`min-w-0 break-words ${here ? "font-semibold" : "group-hover:underline decoration-1 underline-offset-4"}`}>{part.title}</span>
              <span className={`text-[14px] font-medium ${["Coming soon", "Draft"].includes(label) ? "text-apple-subtext" : "text-apple-blue"}`}>{label}</span>
            </>
          );
          const look = "group grid grid-cols-[2rem_minmax(0,1fr)_auto] items-baseline gap-x-2 sm:gap-x-4 py-4 text-[17px] sm:text-[18px] leading-snug";
          return (
            <li key={part.href} aria-current={here ? "page" : undefined} className="border-t border-apple-border">
              {here ? <span className={look}>{row}</span> : <a href={part.href} className={look}>{row}</a>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
