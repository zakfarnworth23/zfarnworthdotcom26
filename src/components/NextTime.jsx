import React, { createContext, useContext } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { COLUMN } from "./Blocks.jsx";
import { ukTime } from "./Countdown.jsx";
import { panelLook } from "./Features.jsx";
import { buttonOn, COLOURS, inkOn } from "../colours.js";
import { comingSoon } from "../storyblok.js";

/** The series a post is in, as { name, parts, at, next }. `next` is null until visitors can open it. */
export const InSeries = createContext(null);

// "Claude & Me: My New Website" is "My New Website" in a list headed "Claude & Me".
const short = (title, name) => (name && title.startsWith(`${name}: `) ? title.slice(name.length + 2) : title);

/** Every part, as { number, title, href, state, here, isNext }, and the next one before it exists. */
function rowsOf({ name, parts, at }, next, blok) {
  const rows = parts.map((part, i) => ({
    number: i + 1,
    title: short(part.title, name),
    here: i === at,
    isNext: i === at + 1,
    href: i === at ? null : part.href,
    state: i === at ? "You’re here" : part.draft || part.status === "Draft" ? "Draft" : comingSoon(part.opens) || (i === at + 1 ? "Next" : "Read"),
  }));
  if (!next && at === parts.length - 1 && blok.title) rows.push({ number: at + 2, title: blok.title, isNext: true, state: blok.when || "Coming soon" });
  return rows;
}

const Title = ({ row, className = "" }) => (row.href ? <a href={row.href} className={`hover:underline underline-offset-4 ${className}`}>{row.title}</a> : <span className={className}>{row.title}</span>);

const Row = ({ row, className }) => (
  <li aria-current={row.here ? "page" : undefined} className={`grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-baseline gap-x-2 py-4 text-[17px] leading-snug ${className} ${row.isNext ? "font-semibold" : ""}`}>
    <span className="tabular-nums">{row.number}</span>
    <Title row={row} className="min-w-0 break-words" />
    <span className="text-[15px]">{row.state}</span>
  </li>
);

const Button = ({ to, colour, className = "" }) => (
  <a href={to.href} style={{ background: colour, color: inkOn(colour) }} className={`group inline-flex items-center gap-3 min-h-[52px] px-6 py-2 rounded-full text-[17px] leading-tight font-semibold hover:opacity-90 transition-opacity ${className}`}>
    {to.words}
    <ArrowRight aria-hidden="true" strokeWidth={2.2} className="flex-none w-5 h-5 motion-safe:group-hover:translate-x-1 transition-transform" />
  </a>
);

const question = "font-semibold tracking-[-0.035em] text-balance break-words";

// The question and a button, with the parts underneath.
function Panel({ rows, label, headline, about, to, panel, button }) {
  return (
    <div style={panel.style} className={`${panel.className || ""} px-6 sm:px-12 pt-8 sm:pt-12 ${rows.length > 1 ? "pb-3 sm:pb-5" : "pb-9 sm:pb-12"}`}>
      <p className="text-[17px] sm:text-[19px] leading-[1.3] font-semibold">{label}</p>
      <h2 className={`${question} mt-3 sm:mt-4 text-[32px] sm:text-[46px] leading-[1.08]`}>{headline}</h2>
      {about && <p className="mt-4 sm:mt-5 text-[17px] sm:text-[19px] leading-[1.45] break-words">{about}</p>}
      {to && <Button to={to} colour={button} className="mt-6 sm:mt-8" />}
      {rows.length > 1 && <ol className="mt-9 sm:mt-11">{rows.map((row) => <Row key={row.number} row={row} className="relative before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-current before:opacity-25" />)}</ol>}
    </div>
  );
}

// The question beside the parts, which are stops along a line.
function Beside({ name, rows, label, headline, about, to, panel, button }) {
  const trail = rows.length > 1;
  return (
    <div className={trail ? "md:grid md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" : ""}>
      <div style={panel.style} className={`${panel.className || ""} px-6 sm:px-10 pt-8 sm:pt-11 pb-9 sm:pb-11 flex flex-col items-start`}>
        <p className="text-[17px] leading-[1.3] font-semibold">{label}</p>
        <h2 className={`${question} mt-3 sm:mt-3.5 text-[30px] sm:text-[38px] leading-[1.1]`}>{headline}</h2>
        {about && <p className="mt-4 text-[17px] leading-[1.45] break-words">{about}</p>}
        {to && <div className="mt-auto pt-7 sm:pt-8"><Button to={to} colour={button} /></div>}
      </div>
      {trail && (
        <div className="px-6 sm:px-8 pt-8 sm:pt-11 pb-8 bg-apple-bg">
          <p className="text-[17px] leading-[1.3] font-semibold">{name}</p>
          <ol className="mt-5 sm:mt-6">
            {rows.map((row, i) => (
              <li key={row.number} aria-current={row.here ? "page" : undefined} className={`relative pl-[30px] ${i < rows.length - 1 ? "pb-6" : ""}`}>
                {i < rows.length - 1 && <span aria-hidden="true" className="absolute left-[6px] top-[24px] bottom-0 w-[2px] bg-apple-border" />}
                <span aria-hidden="true" className={`absolute left-0 top-[5px] w-[14px] h-[14px] rounded-full border-2 ${row.here ? "bg-apple-blue border-apple-blue" : row.href && row.state !== "Draft" ? "border-apple-blue" : "border-apple-subtext"}`} />
                <Title row={row} className={`block text-[17px] leading-[1.35] break-words ${row.isNext ? "font-semibold" : ""}`} />
                <span className="block mt-0.5 text-[15px] text-apple-subtext">{row.state}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

// Only the words, as big as they go, with an arrow.
function Plain({ rows, total, label, headline, about, to, next, blok }) {
  const colour = blok.colour && blok.colour !== "navy" ? panelLook(blok.colour, blok.own_colour).colour : COLOURS.blue;
  return (
    <div className="pt-5 sm:pt-6 border-t-2 border-current">
      <details className="group/parts">
        <summary className={`flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 list-none [&::-webkit-details-marker]:hidden ${rows.length > 1 ? "cursor-pointer" : "pointer-events-none"}`} tabIndex={rows.length > 1 ? undefined : -1}>
          <span className="text-[17px] sm:text-[19px] font-semibold">{label}{total > 1 && next && ` of ${total}`}</span>
          {rows.length > 1 && <span className="inline-flex items-center gap-1 text-[17px] text-apple-blue group-hover/parts:underline underline-offset-4">All parts<ChevronDown aria-hidden="true" className="w-4 h-4 group-open/parts:rotate-180 transition-transform" /></span>}
        </summary>
        <ol className="mt-4 border-b border-apple-border">{rows.map((row) => <Row key={row.number} row={row} className="border-t border-apple-border" />)}</ol>
      </details>
      <div className="mt-4 sm:mt-5 sm:flex sm:items-end sm:justify-between sm:gap-10">
        <h2 className={`${question} text-[38px] sm:text-[54px] lg:text-[60px] leading-[1.03] !tracking-[-0.045em]`}>{next ? <a href={to.href} className="hover:underline decoration-[3px] underline-offset-[6px]">{headline}</a> : headline}</h2>
        {next && (
          <a href={to.href} aria-label={to.words} style={{ background: colour, color: inkOn(colour) }} className="group flex-none mt-6 sm:mt-0 sm:mb-1.5 grid place-items-center w-16 h-16 sm:w-[84px] sm:h-[84px] rounded-full hover:opacity-90 transition-opacity">
            <ArrowRight aria-hidden="true" strokeWidth={1.8} className="w-7 h-7 sm:w-9 sm:h-9 motion-safe:group-hover:translate-x-1 transition-transform" />
          </a>
        )}
      </div>
      {about && <p className="mt-4 sm:mt-5 text-[17px] sm:text-[19px] leading-[1.45] text-apple-subtext break-words">{about}</p>}
      {!next && to && <a href={to.href} className="mt-3 inline-flex items-center gap-2 min-h-[44px] text-[17px] sm:text-[19px] text-apple-blue hover:underline underline-offset-4">{to.words}<ArrowRight aria-hidden="true" className="w-5 h-5" /></a>}
    </div>
  );
}

const LOOKS = { side: Beside, panel: Panel, plain: Plain };

/**
 * Ends a part of a series on a question, with the other parts. Until the next part is
 * out it shows what was typed in and the way to the newsletter; then it leads to that
 * part by itself. Without a question it goes by the next part's title.
 */
export default function NextTime({ blok = {} }) {
  const series = useContext(InSeries);
  const next = series?.next;
  const name = series?.name;
  const headline = blok.question?.trim() || (next ? short(next.title, name) : blok.title);
  if (!headline) return blok._editable ? <p className={`${COLUMN} py-12 px-6 text-center bg-apple-bg text-apple-subtext`}>Ask the question the next part answers</p> : null;
  const soon = next && comingSoon(next.opens);
  const title = next ? short(next.title, name) : blok.title;
  const to = next ? { href: next.href, words: soon ? "See the countdown" : `Read part ${series.at + 2}` } : __NEWSLETTER__ ? { href: "/newsletter", words: "Join my newsletter" } : null;
  const { colour, ...panel } = panelLook(blok.colour || "navy", blok.own_colour);
  const rows = series ? rowsOf(series, next, blok) : [];
  const Look = LOOKS[blok.look] || Beside;
  // The list says these already, where it can be seen.
  const listed = rows.length > 1 && Look !== Plain;
  const about = [!listed && title !== headline && title, soon ? `Opens ${ukTime(new Date(next.opens))}` : !listed && !next && blok.when].filter(Boolean).join(" · ");
  return (
    <section id="series" aria-label={name ? `${name}, all parts` : "Next time"} className={`${COLUMN} scroll-mt-20`}>
      <Look {...{ name, rows, headline, about, to, next, blok, panel }} total={rows.length} label={blok.label || (series ? `Next up, part ${series.at + 2}` : "Next time")} button={buttonOn(colour)} />
    </section>
  );
}
