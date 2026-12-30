import React from "react";
import Layout from "../components/Layout.jsx";
import PostCards from "../components/PostCards.jsx";
import SearchBox from "../components/SearchBox.jsx";
import { latest } from "../data/posts.js";
import { WIDE_PAGE } from "../layout.js";

/** Shown for any address that doesn't exist. */
export default function Missing() {
  return (
    <Layout page="missing">
      <main className="safe-x">
        <div className={`${WIDE_PAGE} pt-14 sm:pt-24 pb-20 sm:pb-28`}>
          <h1 className="max-w-[12ch] text-[56px] sm:text-[clamp(5rem,9vw,9rem)] leading-[0.98] font-semibold tracking-[-0.05em] text-balance">This page isn&apos;t here.</h1>
          <p className="mt-6 sm:mt-8 max-w-[600px] text-[19px] sm:text-2xl leading-[1.45] text-apple-subtext text-pretty">
            It may have moved, or the address may have a typing mistake. Try a search, or <a href="/" className="text-apple-blue hover:underline underline-offset-4">go to the home page</a>.
          </p>
          <div className="mt-9 sm:mt-12 max-w-[640px]"><SearchBox /></div>
          {latest.length > 0 && (
            <section className="mt-16 sm:mt-24">
              <h2 className="mb-6 sm:mb-10 text-[32px] sm:text-[clamp(2.25rem,3.6vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.04em]">The latest.</h2>
              <PostCards posts={latest} />
            </section>
          )}
        </div>
      </main>
    </Layout>
  );
}
