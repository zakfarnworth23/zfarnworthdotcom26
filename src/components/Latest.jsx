import React from "react";
import { ChevronRight } from "lucide-react";
import Reveal from "./Reveal.jsx";
import { latest } from "../data/posts.js";
import { formatDate, imageProps, typeNames } from "../storyblok.js";

// How the lead story and the smaller cards share the page on wide screens,
// by the number of smaller cards, so that every row is always full.
const layouts = {
  0: { grid: "", cards: "" },
  1: { grid: "md:grid-cols-2", cards: "" },
  2: { grid: "lg:grid-cols-[2fr_1fr]", cards: "sm:grid-cols-2 lg:grid-cols-1" },
  3: { grid: "", cards: "sm:grid-cols-3", wideLead: true },
  4: { grid: "lg:grid-cols-2", cards: "sm:grid-cols-2" },
};

function Picture({ post, sizes, large, className = "" }) {
  const cover = imageProps(post.cover, sizes);
  return (
    <div className={`relative overflow-hidden rounded-[14px] sm:rounded-[20px] bg-apple-bg ${className}`}>
      {cover ? (
        <img
          {...cover}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover motion-safe:group-hover:scale-[1.03] transition-transform duration-700"
        />
      ) : (
        // No cover picture: the kind of post stands in for it.
        <div
          aria-hidden="true"
          className={`latest-blank absolute inset-0 flex items-end font-semibold tracking-[-0.04em] leading-none text-white ${
            large ? "p-5 sm:p-8 text-[clamp(2.5rem,6vw,5.5rem)]" : "p-3 sm:p-5 text-[clamp(1.125rem,2.6vw,2.25rem)]"
          }`}
        >
          {post.type === "project" ? "Project" : "News"}.
        </div>
      )}
    </div>
  );
}

function Details({ post, large, className = "" }) {
  return (
    <div className={className}>
      <h3
        className={`font-semibold text-balance break-words group-hover:underline decoration-2 underline-offset-4 ${
          large
            ? "text-[28px] sm:text-[clamp(2rem,3.2vw,3.25rem)] leading-[1.08] tracking-[-0.03em]"
            : "text-[19px] sm:text-[22px] leading-[1.2] tracking-[-0.018em]"
        }`}
      >
        {/* The link covers the whole card. */}
        <a href={`/projects/${post.slug}`} className="after:absolute after:inset-0 after:rounded-[20px]">
          {post.title}
        </a>
      </h3>
      {post.summary && (
        <p
          className={`text-apple-subtext text-pretty ${
            large ? "mt-3 text-[19px] sm:text-[21px] leading-[1.4]" : "mt-2 text-[17px] leading-[1.4] hidden sm:line-clamp-3"
          }`}
        >
          {post.summary}
        </p>
      )}
      {/* The first divider on each line is clipped off the left edge. */}
      <div className={`overflow-hidden text-sm text-apple-subtext ${large ? "mt-4" : "mt-2 sm:mt-3"}`}>
        <p className="-ml-[11px] flex flex-wrap *:border-l *:border-apple-border *:px-2.5">
          <time dateTime={post.date}>{formatDate(post.date)}</time>
          <span>{typeNames[post.type] || "News"}</span>
        </p>
      </div>
    </div>
  );
}

/** The newest posts as a news front page: one lead story and up to four cards. */
export default function Latest() {
  if (!latest.length) return null;
  const [lead, ...others] = latest;
  const layout = layouts[others.length];
  // A lead story on its own row puts its words beside the picture.
  const beside = layout.wideLead || !others.length;

  return (
    <section id="latest" className="safe-x scroll-mt-11">
      <div className="max-w-[1680px] mx-auto px-6 sm:px-10 lg:px-16 pt-20 sm:pt-32 short:pt-14">
        <div className="mb-10 sm:mb-14 flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
          <h2 className="text-[clamp(2.75rem,6vw,6rem)] leading-none font-semibold tracking-[-0.04em]">
            The latest.
          </h2>
          <a href="/projects" className="inline-flex items-center min-h-[44px] text-[17px] text-apple-blue hover:underline underline-offset-4">
            See all projects and news
            <ChevronRight className="w-4 h-4 ml-0.5" />
          </a>
        </div>

        <Reveal className={`grid gap-x-6 lg:gap-x-8 gap-y-10 ${layout.grid}`}>
          <article
            className={`reveal-item group relative ${
              beside ? "grid md:grid-cols-[3fr_2fr] gap-x-10 gap-y-5 md:items-center" : "flex flex-col gap-5"
            }`}
          >
            <Picture post={lead} large sizes="(min-width: 1024px) 60vw, 100vw" className={`aspect-video ${beside ? "" : "lg:grow"}`} />
            <Details post={lead} large />
          </article>

          {others.length > 0 && (
            <div className={`grid gap-x-6 lg:gap-x-8 gap-y-6 sm:gap-y-10 content-start ${layout.cards}`}>
              {others.map((post, i) => {
                // A pair of posts gets two equal cards.
                const large = others.length === 1;
                return (
                  <article
                    key={post.slug}
                    style={{ transitionDelay: `${(i + 1) * 80}ms` }}
                    className={`reveal-item group relative ${
                      large
                        ? "flex flex-col gap-5"
                        : "grid grid-cols-[2fr_3fr] gap-x-4 items-start sm:flex sm:flex-col sm:gap-4 border-t border-apple-border pt-6 sm:border-0 sm:pt-0"
                    }`}
                  >
                    <Picture post={post} large={large} sizes="(min-width: 640px) 50vw, 40vw" className="aspect-video sm:w-full" />
                    <Details post={post} large={large} />
                  </article>
                );
              })}
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
