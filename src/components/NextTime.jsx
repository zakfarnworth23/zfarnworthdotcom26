import React, { createContext, useContext } from "react";
import { ArrowRight } from "lucide-react";
import { COLUMN } from "./Blocks.jsx";
import { ukTime } from "./Countdown.jsx";
import { panelLook, Prompt } from "./Features.jsx";
import { buttonOn, inkOn } from "../colours.js";
import { comingSoon } from "../storyblok.js";

/** The next part of the series a post is in, as { number, title, href, opens }, if visitors can open it. */
export const NextPart = createContext(null);

/**
 * Ends a part of a series on a question. Until the next part is out it shows what
 * was typed in and the way to the newsletter; then it leads to that part by itself.
 */
export default function NextTime({ blok }) {
  const next = useContext(NextPart);
  if (!blok.question?.trim()) return <Prompt blok={blok}>Ask the question the next part answers</Prompt>;
  const { colour, ...panel } = panelLook(blok.colour || "navy", blok.own_colour);
  const button = buttonOn(colour);
  const soon = next && comingSoon(next.opens);
  const about = [next?.title || blok.title, soon ? `Opens ${ukTime(new Date(next.opens))}` : !next && blok.when].filter(Boolean);
  const to = next ? { href: next.href, words: soon ? "See the countdown" : `Read part ${next.number}` } : __NEWSLETTER__ ? { href: "/newsletter", words: "Join my newsletter" } : null;
  return (
    <section style={panel.style} className={`${COLUMN} ${panel.className || ""} px-6 sm:px-12 pt-8 sm:pt-12 pb-9 sm:pb-12`}>
      <p className="text-[17px] sm:text-[19px] leading-[1.3] font-semibold">{blok.label || "Next time"}</p>
      <h2 className="mt-3 sm:mt-4 text-[32px] sm:text-[46px] leading-[1.08] font-semibold tracking-[-0.035em] text-balance break-words">{blok.question}</h2>
      {about.length > 0 && <p className="mt-5 sm:mt-6 text-[17px] sm:text-[19px] leading-[1.45] break-words">{about.map((part, i) => <span key={i} className={i ? "block" : "block font-semibold"}>{part}</span>)}</p>}
      {to && (
        <a href={to.href} style={{ background: button, color: inkOn(button) }} className="group mt-6 sm:mt-8 inline-flex items-center gap-3 min-h-[52px] px-6 py-2 rounded-full text-[17px] leading-tight font-semibold hover:opacity-90 transition-opacity">
          {to.words}
          <ArrowRight aria-hidden="true" strokeWidth={2.2} className="flex-none w-5 h-5 motion-safe:group-hover:translate-x-1 transition-transform" />
        </a>
      )}
    </section>
  );
}
