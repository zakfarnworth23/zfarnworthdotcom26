import React, { useEffect, useState } from "react";
import posts, { ownPages } from "virtual:posts";
import { search } from "../search.js";
import { comingSoon, formatDate, typeNames } from "../storyblok.js";

/** What matches `query`. With nothing typed yet, `idle` is shown instead. */
export default function SearchResults({ query, idle = null, onFollow }) {
  // The words of every post and page, fetched only once someone opens a search.
  const [bodies, setBodies] = useState(window.__content?.words);
  useEffect(() => {
    if (!bodies) fetch("/search.json").then((response) => response.json()).then(setBodies).catch(() => {});
  }, []);
  const asked = query.trim();
  const found = search(query, [...posts, ...ownPages], bodies);
  return (
    <>
      <p role="status" className={asked ? "mt-6 text-[17px] text-apple-subtext" : "sr-only"}>
        {asked && (found.length ? `${found.length} ${found.length === 1 ? "result" : "results"}` : `Nothing found for “${asked}”. Try a different word.`)}
      </p>
      {asked ? <Results items={found} onFollow={onFollow} /> : idle}
    </>
  );
}

/** A list of posts and pages. `className` goes on each one. */
export const Results = ({ items, onFollow, className = "" }) => (
  <ul className="mt-3">
    {items.map((item, i) => (
      <li key={item.href} className={`group relative py-5 sm:py-6 border-b border-apple-border ${className}`} style={{ "--i": i }}>
        <h2 className="text-[23px] sm:text-[27px] leading-[1.2] font-semibold tracking-[-0.025em] break-words group-hover:underline decoration-2 underline-offset-4">
          <a href={item.href} onClick={onFollow} {...(item.href.startsWith("http") && { target: "_blank", rel: "noreferrer" })} className="after:absolute after:inset-0">{item.title}</a>
        </h2>
        {item.summary && <p className="mt-2 text-[17px] leading-[1.5] text-apple-subtext line-clamp-2">{item.summary}</p>}
        <p className="mt-2.5 text-[15px] text-apple-subtext">
          {item.type ? [item.status || comingSoon(item.opens), typeNames[item.type] || "News", item.category?.name, formatDate(item.date)].filter(Boolean).join(" · ") : "Page"}
        </p>
      </li>
    ))}
  </ul>
);
