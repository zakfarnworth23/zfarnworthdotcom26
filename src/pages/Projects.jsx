import React, { useState } from "react";
import Layout from "../components/Layout.jsx";
import PostCards from "../components/PostCards.jsx";
import { news, projects } from "../data/posts.js";

const title = "mb-10 sm:mb-14 font-semibold tracking-[-0.045em] leading-none";

// News leads the page when there are no projects yet.
const NewsHeading = projects.length ? "h2" : "h1";

// The categories in use, by name. Uncategorised posts only appear under All.
const categories = [
  ...new Map(news.filter((post) => post.category).map(({ category }) => [category.value, category])).values(),
].sort((a, b) => a.name.localeCompare(b.name));
// With one category covering everything there is nothing to choose between.
const canFilter = categories.length > 1 || (categories.length === 1 && news.some((post) => !post.category));

/** News, with buttons to show one category. The choice is kept in the address. */
function News() {
  const [chosen, setChosen] = useState(() => {
    const asked = new URLSearchParams(window.location.search).get("category");
    return canFilter && categories.some(({ value }) => value === asked) ? asked : null;
  });
  const choose = (value) => {
    setChosen(value);
    const query = value ? `?category=${encodeURIComponent(value)}` : "";
    window.history.replaceState(null, "", `/projects${query}#news`);
  };
  const shown = chosen ? news.filter((post) => post.category?.value === chosen) : news;

  return (
    <>
      {canFilter && (
        <div role="group" aria-label="Show news about" className="-mt-3 sm:-mt-5 mb-8 sm:mb-10 flex flex-wrap gap-2.5">
          {[{ value: null, name: "All" }, ...categories].map(({ value, name }) => (
            <button
              key={name}
              onClick={() => choose(value)}
              aria-pressed={chosen === value}
              className={`px-5 min-h-[44px] rounded-full text-[15px] font-medium transition-colors ${
                chosen === value ? "bg-apple-text text-apple-page" : "bg-apple-bg text-apple-text hover:bg-apple-border"
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <PostCards posts={shown} as={projects.length ? "h3" : "h2"} reveal />
    </>
  );
}

export default function Projects() {
  return (
    <Layout page={projects.length ? "projects" : "news"}>
      <main className="safe-x">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-10 lg:px-16 pt-14 sm:pt-24 pb-20 sm:pb-28">
          {projects.length > 0 && (
            <>
              <h1 className={`text-[clamp(3.25rem,8.4vw,8.75rem)] ${title}`}>Projects.</h1>
              <PostCards posts={projects} as="h2" reveal />
            </>
          )}

          {news.length > 0 && (
            <section id="news" className={`scroll-mt-11 ${projects.length ? "pt-20 sm:pt-28" : ""}`}>
              <NewsHeading className={`text-[clamp(2.75rem,6vw,6rem)] ${title}`}>News.</NewsHeading>
              <News />
            </section>
          )}
        </div>
      </main>
    </Layout>
  );
}
