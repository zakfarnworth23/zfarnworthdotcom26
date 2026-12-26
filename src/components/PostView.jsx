import React from "react";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import Blocks from "./Blocks.jsx";
import { editable, formatDate, imageProps, postType, readLink, typeNames } from "../storyblok.js";

/** A whole post. Used by the public post pages and by the Storyblok editor. */
export default function PostView({ story }) {
  const { content } = story;
  const type = postType(story);
  const isProject = type === "project";
  const link = readLink(content.link);
  const cover = imageProps(content.cover);
  const date = content.date || story.date || story.first_published_at;

  return (
    <main className="safe-x">
      <article {...editable(content)} className="px-4 sm:px-10 lg:px-16 pt-9 sm:pt-20 pb-14 sm:pb-24">
        <header className="max-w-[1552px] mx-auto">
          <p className="text-[15px] sm:text-[17px] font-medium text-apple-subtext">
            {typeNames[type] || "News"}
            {date && <> · <time dateTime={date.slice(0, 10)}>{formatDate(date)}</time></>}
          </p>
          <h1 className="mt-3 sm:mt-4 text-[clamp(2.125rem,9.4vw,2.5rem)] sm:text-[clamp(2.75rem,5.4vw,5.5rem)] leading-[1.06] sm:leading-[1.04] font-semibold tracking-[-0.04em] sm:text-balance break-words">
            {content.title || story.name}
          </h1>
          {content.summary && (
            <p className="mt-4 sm:mt-6 text-xl sm:text-[clamp(1.5rem,2.1vw,2rem)] leading-[1.35] font-medium tracking-[-0.012em] text-apple-subtext sm:text-pretty">
              {content.summary}
            </p>
          )}
        </header>

        {cover && (
          <img
            {...cover}
            className="block w-full max-w-[1552px] mx-auto mt-8 sm:mt-16 aspect-[4/3] sm:aspect-[2/1] object-cover rounded-[20px] sm:rounded-[28px]"
          />
        )}

        {content.body?.length > 0 && (
          <div className={`post-blocks ${!cover && content.body[0].component === "text" ? "mt-6 sm:mt-10" : "mt-9 sm:mt-16"}`}>
            <Blocks bloks={content.body} />
          </div>
        )}

        {link && (
          <div className="max-w-[1552px] mx-auto mt-9 sm:mt-14">
            {link.embed && (
              <iframe
                key={link.embed}
                src={link.embed}
                title="Post on LinkedIn"
                loading="lazy"
                allowFullScreen
                className="block w-full max-w-[800px] h-[850px] sm:h-[900px] mb-6 rounded-[14px] border border-apple-border bg-white"
              />
            )}
            <a href={link.url} target="_blank" rel="noreferrer" className="inline-flex items-center min-h-[44px] text-[17px] text-apple-blue hover:underline underline-offset-4">
              {link.site === "LinkedIn" ? "View on LinkedIn" : `Read on ${link.site}`}
              <ArrowUpRight className="w-4 h-4 ml-1" />
            </a>
          </div>
        )}
      </article>

      <div className="px-4 sm:px-10 lg:px-16 border-t border-apple-border">
        <a href={isProject ? "/projects" : "/projects#news"} className="max-w-[1552px] mx-auto py-5 sm:py-8 flex items-center text-[17px] text-apple-blue hover:underline underline-offset-4">
          {isProject ? "See all projects" : "See all news"}
          <ChevronRight className="w-4 h-4 ml-0.5" />
        </a>
      </div>
    </main>
  );
}
