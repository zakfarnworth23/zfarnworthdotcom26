import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import Blocks from "./Blocks.jsx";

// The other layout for a post. On a laptop a slim column down the left has the
// date, key facts, what is on the page and ways to share, and the words line up
// with the right of the photo. Smaller screens have it all in one column.

// Posts in these categories have it unless they say otherwise, once there is enough
// to go in the column.
const CATEGORIES = ["technology", "history"];
const headingsIn = (body) =>
  (body || []).reduce((count, blok) => count + (blok.component === "headline" ? 1 : (blok.content?.content || []).filter(({ type, attrs }) => type === "heading" && (attrs?.level || 2) <= 2).length), 0);
export const hasSide = ({ layout, category, facts, body }) =>
  layout === "side" || (layout !== "usual" && CATEGORIES.includes(category) && (Boolean(facts?.trim()) || headingsIn(body) > 1));

/** "Where: London" on each line, as [["Where", "London"]]. */
export const factsOf = (text) =>
  (text || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [, name, fact] = line.match(/^([^:]{1,40}):\s+(.+)$/) || [];
      return fact ? [name.trim(), fact.trim()] : ["", line];
    });

const title = "text-[15px] font-semibold";

export const Facts = ({ facts, className = "" }) => (
  <section aria-label="At a glance" className={className}>
    <h2 className="sr-only">At a glance</h2>
    <dl className="space-y-4 text-[17px] lg:text-[15px] leading-[1.5]">
      {facts.map(([name, fact], i) => (
        <div key={i}>
          {name && <dt className="font-semibold">{name}</dt>}
          <dd className="text-apple-subtext break-words">{fact}</dd>
        </div>
      ))}
    </dl>
  </section>
);

// Blocks that take the whole width of the page, so nothing can be beside them.
const isWide = (blok) =>
  ["cover", "in_short", "questions", "numbers"].includes(blok.component) ||
  (blok.component === "gallery" && Boolean(blok.images?.length)) ||
  (["image", "media"].includes(blok.component) && blok.wide) ||
  (blok.component === "steps" && (blok.items || []).some(({ image }) => image?.filename));

/** The blocks in order, as runs that are either all wide or all not. */
function runsOf(body) {
  const runs = [];
  for (const blok of body) {
    const wide = isWide(blok);
    if (runs.at(-1)?.wide === wide) runs.at(-1).bloks.push(blok);
    else runs.push({ wide, bloks: [blok] });
  }
  return runs;
}

const slug = (words) => words.toLowerCase().replace(/[^\p{L}\d]+/gu, "-").replace(/^-|-$/g, "") || "part";

// The headings in the post, each given an address, and the one being read.
function useHeadings(area, body) {
  const [headings, setHeadings] = useState([]);
  const [now, setNow] = useState(null);
  useEffect(() => {
    const used = new Set();
    const found = [...area.current.querySelectorAll("h2")].filter((heading) => heading.textContent.trim() && !heading.closest('.post-aside, nav, [data-block="in_short"], [data-block="photo_card"], [data-block="next_time"]'));
    setHeadings(
      found.map((heading) => {
        const words = heading.textContent.trim();
        let id = slug(words);
        for (let more = 2; used.has(id) || (document.getElementById(id) && document.getElementById(id) !== heading); more++) id = `${slug(words)}-${more}`;
        used.add(id);
        heading.id = id;
        return { id, words };
      })
    );
    const follow = () => setNow((found.filter((heading) => heading.getBoundingClientRect().top < 180).at(-1) || found[0])?.id);
    follow();
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  }, [body]);
  return { headings, now };
}

// Each stretch between wide blocks has its own copy of the column. Only the highest
// one on screen shows, so that it is never seen twice.
function useOneAtATime(area, changes) {
  useEffect(() => {
    const choose = () => {
      const columns = [...area.current.querySelectorAll("[data-column]")];
      const shown = columns.find((column) => column.getClientRects().length && column.getBoundingClientRect().bottom > 100);
      columns.forEach((column) => column.classList.toggle("is-spare", Boolean(shown) && column !== shown));
    };
    choose();
    const watch = new ResizeObserver(choose);
    watch.observe(area.current);
    window.addEventListener("scroll", choose, { passive: true });
    return () => {
      watch.disconnect();
      window.removeEventListener("scroll", choose);
    };
  }, changes);
}

const OnThisPage = ({ headings, now, quiet }) => (
  <nav aria-label="On this page" aria-hidden={quiet || undefined}>
    <h2 className={title}>On this page</h2>
    <ul className="mt-2.5">
      {headings.map(({ id, words }) => (
        <li key={id}>
          <a href={`#${id}`} tabIndex={quiet ? -1 : undefined} aria-current={id === now ? "true" : undefined} className={`block py-1.5 pl-3.5 border-l-2 text-[15px] leading-[1.4] break-words transition-colors ${id === now ? "border-apple-blue text-apple-blue font-medium" : "border-apple-border text-apple-subtext hover:text-apple-text"}`}>{words}</a>
        </li>
      ))}
    </ul>
  </nav>
);

// What is on the page again, further down, if there is room for it there.
function Again({ children }) {
  const column = useRef(null);
  const [fits, setFits] = useState(false);
  useLayoutEffect(() => {
    const measure = () => setFits(column.current.clientHeight > column.current.firstChild.scrollHeight + 60);
    const watch = new ResizeObserver(measure);
    watch.observe(column.current);
    return () => watch.disconnect();
  }, []);
  return (
    <div className="hidden lg:block relative">
      <div ref={column} className={`absolute inset-0 ${fits ? "" : "invisible"}`}><div data-column className="post-spare is-spare sticky top-[84px]">{children}</div></div>
    </div>
  );
}

/** The blocks of a post, with the column beside them. `children` go at its foot. */
export function SideBlocks({ body, facts, children }) {
  const area = useRef(null);
  const { headings, now } = useHeadings(area, body);
  useOneAtATime(area, [body, headings]);
  const runs = runsOf(body);
  const main = runs.findIndex(({ wide }) => !wide);
  const contents = (quiet) => headings.length > 1 && <OnThisPage headings={headings} now={now} quiet={quiet} />;
  return (
    <div ref={area} className="post-blocks mt-8 sm:mt-10">
      {runs.map(({ wide, bloks }, i) =>
        wide ? (
          <Blocks key={i} bloks={bloks} />
        ) : (
          // These two say what its first block would, for the gap above it.
          <div key={i} data-block={bloks[0].component} data-space={bloks[0].space || undefined} className="post-run">
            {i === main ? (
              <div className="hidden lg:block">
                <div data-column className="post-aside post-spare sticky top-[84px] space-y-7">
                  {facts.length > 0 && <Facts facts={facts} />}
                  {contents()}
                  {children}
                </div>
              </div>
            ) : (
              <Again>{contents(true)}</Again>
            )}
            <div className="post-blocks min-w-0"><Blocks bloks={bloks} /></div>
          </div>
        )
      )}
    </div>
  );
}
