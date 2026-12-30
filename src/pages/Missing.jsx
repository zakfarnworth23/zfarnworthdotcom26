import React, { useState } from "react";
import BurningNumber from "../components/BurningNumber.jsx";
import Layout from "../components/Layout.jsx";
import PostCards from "../components/PostCards.jsx";
import SearchBox from "../components/SearchBox.jsx";
import { latest } from "../data/posts.js";
import { WIDE_PAGE } from "../layout.js";

const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Shown for any address that doesn't exist. */
export default function Missing() {
  const [saved, setSaved] = useState(false);
  return (
    <Layout page="missing" darkNav>
      <main>
        <section className="theme-dark safe-x bg-[#050807] text-white">
          <BurningNumber onOut={() => setSaved(true)} onRelight={() => setSaved(false)} className="h-[44svh] min-h-[250px] sm:h-[54svh] short:h-[70svh]" />
          <div className={`${WIDE_PAGE} pt-8 sm:pt-12 pb-16 sm:pb-24`}>
            <h1 className="text-[44px] sm:text-[clamp(4rem,7vw,7rem)] leading-[1] font-semibold tracking-[-0.045em] text-balance">
              {saved ? "You put it out." : "This page met its doom."}
            </h1>
            <p role="status" className="mt-5 sm:mt-7 max-w-[620px] text-[19px] sm:text-2xl leading-[1.45] text-[#a9bdb1] text-pretty">
              {saved
                ? "Brave work. The page is still gone, though."
                : `It moved, or it never existed.${calm ? "" : " Rub out the flames if you like."}`}
            </p>
            <div className="mt-9 sm:mt-12 grid lg:grid-cols-[minmax(0,640px)_auto] gap-6 lg:gap-10 items-center justify-start">
              <SearchBox />
              <a href="/" className="justify-self-start inline-flex items-center px-8 min-h-[56px] rounded-full text-[17px] font-medium text-[#04140b] bg-[#5fdc8a] hover:bg-[#8ff0ad] transition-colors">
                Escape to safety
              </a>
            </div>
          </div>
        </section>
        {latest.length > 0 && (
          <section className="safe-x">
            <div className={`${WIDE_PAGE} pt-14 sm:pt-20 pb-20 sm:pb-28`}>
              <h2 className="mb-6 sm:mb-10 text-[32px] sm:text-[clamp(2.25rem,3.6vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.04em]">Survivors.</h2>
              <PostCards posts={latest} />
            </div>
          </section>
        )}
      </main>
    </Layout>
  );
}
