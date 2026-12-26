import React from "react";
import { ChevronRight } from "lucide-react";
import Blocks from "./Blocks.jsx";
import { editable, formatDate, imageProps, typeNames } from "../storyblok.js";

/** A whole post. Used by the public post pages and by the Storyblok editor. */
export default function PostView({ story }) {
  const { content } = story;
  const isProject = content.type === "project";
  const cover = imageProps(content.cover);
  const date = content.date || story.date || story.first_published_at;

  return (
    <main className="safe-x">
      <article {...editable(content)} className="px-6 sm:px-10 pt-14 sm:pt-24 pb-20 sm:pb-28">
        <header className="max-w-[1200px] mx-auto">
          <p className="text-[15px] sm:text-[17px] font-medium text-apple-subtext">
            {typeNames[content.type] || "News"}
            {date && <> · <time dateTime={date.slice(0, 10)}>{formatDate(date)}</time></>}
          </p>
          <h1 className="mt-4 text-[clamp(2.75rem,7.2vw,6.5rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance break-words">
            {content.title || story.name}
          </h1>
          {content.summary && (
            <p className="mt-6 sm:mt-8 max-w-[820px] text-[21px] sm:text-[26px] leading-[1.4] font-medium tracking-[-0.012em] text-apple-subtext text-pretty">
              {content.summary}
            </p>
          )}
        </header>

        {cover && (
          <img
            {...cover}
            className="block w-full max-w-[1680px] mx-auto mt-12 sm:mt-16 aspect-[4/3] sm:aspect-[2/1] object-cover rounded-[20px] sm:rounded-[28px]"
          />
        )}

        <div className="mt-14 sm:mt-20 space-y-14 sm:space-y-20">
          <Blocks bloks={content.body} />
        </div>
      </article>

      <div className="border-t border-apple-border">
        <a href={isProject ? "/projects" : "/projects#news"} className="max-w-[1200px] mx-auto px-6 sm:px-10 xl:px-0 py-8 flex items-center text-[17px] text-apple-blue hover:underline underline-offset-4">
          {isProject ? "See all projects" : "See all news"}
          <ChevronRight className="w-4 h-4 ml-0.5" />
        </a>
      </div>
    </main>
  );
}
