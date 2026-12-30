import React, { useState } from "react";
import Layout from "../components/Layout.jsx";
import SearchBox from "../components/SearchBox.jsx";
import SearchResults from "../components/SearchResults.jsx";

export default function Search() {
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get("q") || "");
  const type = (text) => {
    setQuery(text);
    window.history.replaceState(null, "", text.trim() ? `/search?q=${encodeURIComponent(text.trim())}` : "/search");
  };

  return (
    <Layout page="search">
      <main className="safe-x">
        <div className="max-w-[900px] mx-auto px-4 sm:px-10 pt-9 sm:pt-20 pb-20 sm:pb-28 min-h-[70vh]">
          <h1 className="mb-7 sm:mb-10 text-[40px] sm:text-[64px] leading-none font-semibold tracking-[-0.04em]">Search.</h1>
          <SearchBox value={query} onChange={type} autoFocus />
          <SearchResults query={query} />
        </div>
      </main>
    </Layout>
  );
}
