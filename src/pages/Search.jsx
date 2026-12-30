import React, { useEffect, useState } from "react";
import posts from "virtual:posts";
import Layout from "../components/Layout.jsx";
import SearchBox from "../components/SearchBox.jsx";
import { search } from "../search.js";
import { comingSoon, formatDate, typeNames } from "../storyblok.js";

export default function Search() {
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get("q") || "");
  // The words of every post, fetched only on this page.
  const [bodies, setBodies] = useState(window.__content?.words);
  useEffect(() => {
    if (!bodies) fetch("/search.json").then((response) => response.json()).then(setBodies).catch(() => {});
  }, []);
  const type = (text) => {
    setQuery(text);
    window.history.replaceState(null, "", text.trim() ? `/search?q=${encodeURIComponent(text.trim())}` : "/search");
  };
  const found = search(query, posts, bodies);

  return (
    <Layout page="search">
      <main className="safe-x">
        <div className="max-w-[900px] mx-auto px-4 sm:px-10 pt-9 sm:pt-20 pb-20 sm:pb-28 min-h-[70vh]">
          <h1 className="mb-7 sm:mb-10 text-[40px] sm:text-[64px] leading-none font-semibold tracking-[-0.04em]">Search.</h1>
          <SearchBox value={query} onChange={type} autoFocus />
          <p role="status" className="mt-6 text-[17px] text-apple-subtext">
            {query.trim() && (found.length ? `${found.length} ${found.length === 1 ? "result" : "results"}` : `Nothing found for “${query.trim()}”. Try a different word.`)}
          </p>
          <ul className="mt-3">
            {found.map((item) => (
              <li key={item.href} className="group relative py-6 border-b border-apple-border">
                <h2 className="text-[23px] sm:text-[27px] leading-[1.2] font-semibold tracking-[-0.025em] break-words group-hover:underline decoration-2 underline-offset-4">
                  <a href={item.href} {...(item.href.startsWith("http") && { target: "_blank", rel: "noreferrer" })} className="after:absolute after:inset-0">{item.title}</a>
                </h2>
                {item.summary && <p className="mt-2 text-[17px] leading-[1.5] text-apple-subtext line-clamp-2">{item.summary}</p>}
                <p className="mt-2.5 text-[15px] text-apple-subtext">
                  {item.type ? [item.status || comingSoon(item.opens), typeNames[item.type] || "News", item.category?.name, formatDate(item.date)].filter(Boolean).join(" · ") : "Page"}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </Layout>
  );
}
