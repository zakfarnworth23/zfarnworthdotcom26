import React, { createContext, useContext } from "react";
import published from "virtual:posts";
import { WIDE } from "./Blocks.jsx";
import { SmallStories } from "./NewsView.jsx";
import PostCards from "./PostCards.jsx";
import { partsOf, together } from "../series.js";

/** Posts that the Storyblok editor has and visitors don't yet. */
export const ExtraPosts = createContext([]);

function choose(blok, posts) {
  const count = Number(blok.count) || 3;
  if (blok.show === "chosen") return (blok.posts || []).map((id) => posts.find((post) => post.id === id)).filter(Boolean);
  if (blok.show === "series") return partsOf(posts, blok.series).slice(0, 12);
  return together(blok.show === "category" ? posts.filter(({ category }) => category?.value === blok.category) : posts).slice(0, count);
}

/** Cards for some of the posts, which keep themselves up to date. */
export default function PostRow({ blok }) {
  const extra = useContext(ExtraPosts);
  const posts = choose(blok, [...extra, ...published.filter(({ id }) => !extra.some((post) => post.id === id))]);
  // Only the Storyblok editor marks blocks `_editable`.
  if (!posts.length) return blok._editable ? <p className={`${WIDE} py-12 px-6 text-center bg-apple-bg text-apple-subtext`}>No published posts to show here yet. Visitors won&apos;t see this part.</p> : null;
  return (
    <section className={WIDE}>
      {blok.heading && <h2 className="mb-4 sm:mb-6 text-[32px] sm:text-[clamp(2.25rem,3.6vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.04em]">{blok.heading}</h2>}
      {blok.look === "small" ? <SmallStories posts={posts} /> : <PostCards posts={posts} />}
    </section>
  );
}
