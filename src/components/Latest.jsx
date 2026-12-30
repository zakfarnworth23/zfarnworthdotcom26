import React from "react";
import { ChevronRight } from "lucide-react";
import PostCards from "./PostCards.jsx";
import { latest, projects } from "../data/posts.js";

/** The newest posts, for the home page. */
export default function Latest() {
  if (!latest.length) return null;
  return (
    <section id="latest" className="safe-x scroll-mt-11">
      <div className="max-w-[1680px] mx-auto px-4 sm:px-10 lg:px-16 pt-20 sm:pt-32 short:pt-14">
        <div className="mb-10 sm:mb-14 flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
          <h2 className="text-[clamp(2.75rem,6vw,6rem)] leading-none font-semibold tracking-[-0.04em]">
            The latest.
          </h2>
          <a href={projects.length ? "/projects" : "/news"} className="inline-flex items-center min-h-[44px] text-[17px] text-apple-blue hover:underline underline-offset-4">
            {projects.length ? "See all projects" : "See all news"}
            <ChevronRight className="w-4 h-4 ml-0.5" />
          </a>
        </div>
        <PostCards posts={latest} reveal />
      </div>
    </section>
  );
}
