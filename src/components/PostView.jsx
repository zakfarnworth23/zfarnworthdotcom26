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
      <article {...editable(content)} className="px-6 sm:px-10 lg:px-16 pt-14 sm:pt-24 pb-20 sm:pb-28">
        <header className="max-w-[1552px] mx-auto">
          <p className="text-[15px] sm:text-[17px] font-medium text-apple-subtext">
            {typeNames[content.type] || "News"}
            {date && <> · <time dateTime={date.slice(0, 10)}>{formatDate(date)}</time></>}
          </p>
          <h1 className="mt-4 text-[clamp(2.75rem,8.4vw,8.75rem)] leading-none font-semibold tracking-[-0.045em] text-balance break-words">
            {content.title || story.name}
          </h1>
          {content.summary && (
            <p className="mt-6 sm:mt-8 max-w-[1100px] text-[21px] sm:text-[clamp(1.625rem,2.4vw,2.25rem)] leading-[1.35] font-medium tracking-[-0.012em] text-apple-subtext text-pretty">
              {content.summary}
            </p>
          )}
        </header>

        {cover && (
          <img
            {...cover}
            className="block w-full max-w-[1552px] mx-auto mt-12 sm:mt-16 aspect-[4/3] sm:aspect-[2/1] object-cover rounded-[20px] sm:rounded-[28px]"
          />
        )}

        {content.body?.length > 0 && (
          <div className={`post-blocks ${!cover && content.body[0].component === "text" ? "mt-8 sm:mt-10" : "mt-12 sm:mt-16"}`}>
            <Blocks bloks={content.body} />
          </div>
        )}
      </article>

      <div className="px-6 sm:px-10 lg:px-16 border-t border-apple-border">
        <a href={isProject ? "/projects" : "/projects#news"} className="max-w-[1552px] mx-auto py-8 flex items-center text-[17px] text-apple-blue hover:underline underline-offset-4">
          {isProject ? "See all projects" : "See all news"}
          <ChevronRight className="w-4 h-4 ml-0.5" />
        </a>
      </div>
    </main>
  );
}
