import React from "react";
import { ArrowUpRight, ChevronRight, Facebook, Linkedin, Mail } from "lucide-react";
import Blocks, { COLUMN, WIDE } from "./Blocks.jsx";
import PostCards from "./PostCards.jsx";
import posts, { categories } from "virtual:posts";
import { editable, formatDate, imageProps, postType, readLink } from "../storyblok.js";

function Share({ title }) {
  const url = encodeURIComponent(window.location.origin + window.location.pathname);
  const places = [
    ["LinkedIn", Linkedin, `https://www.linkedin.com/sharing/share-offsite/?url=${url}`],
    ["Facebook", Facebook, `https://www.facebook.com/sharer/sharer.php?u=${url}`],
    ["email", Mail, `mailto:?subject=${encodeURIComponent(title)}&body=${url}`],
  ];
  return (
    <div className={`${COLUMN} mt-10 sm:mt-12 flex items-center gap-1 text-[17px]`}>
      <span className="mr-2">Share this article:</span>
      {places.map(([name, Icon, href]) => (
        <a
          key={name}
          href={href}
          {...(href.startsWith("http") && { target: "_blank", rel: "noreferrer" })}
          aria-label={`Share by ${name}`}
          className="w-11 h-11 grid place-items-center text-apple-blue hover:opacity-70 transition-opacity"
        >
          <Icon className="w-[22px] h-[22px]" />
        </a>
      ))}
    </div>
  );
}

// Up to three other posts: the same category first, then the same kind.
function related(href, type, category) {
  const score = (post) =>
    (category && post.category?.value === category ? 2 : 0) +
    ((post.type === "project") === (type === "project") ? 1 : 0);
  return posts
    .filter((post) => post.href !== href)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 3);
}

const ruled = "pb-4 border-b border-apple-text/40 font-semibold tracking-[-0.025em] leading-[1.15] break-words";

/**
 * A whole post: title, date, summary, cover picture, design blocks, then share
 * links and related posts. The Storyblok editor shows it with `preview`.
 */
export default function PostView({ story, preview = false }) {
  const { content } = story;
  const type = postType(story);
  const link = readLink(content.link);
  const cover = imageProps(content.cover);
  const date = content.date || story.date || story.first_published_at;
  const category = categories[content.category];
  const title = content.title || story.name;
  const more = related(`/${story.full_slug}`, type, content.category);

  return (
    <main className="safe-x">
      <div className="px-4 sm:px-10 lg:px-16 pt-8 sm:pt-14 pb-14 sm:pb-24">
        <article {...editable(content)}>
          <header>
            <h1 className={`${WIDE} ${ruled} text-[28px] sm:text-[clamp(2.25rem,3.6vw,3.25rem)]`}>{title}</h1>
            {(date || category) && (
              <p className="mt-7 sm:mt-10 text-center text-[15px] text-apple-subtext">
                {category &&
                  (type === "project" ? (
                    category
                  ) : (
                    <a href={`/projects?category=${encodeURIComponent(content.category)}#news`} className="text-apple-blue hover:underline underline-offset-4">
                      {category}
                    </a>
                  ))}
                {date && category && " · "}
                {date && <>Published <time dateTime={date.slice(0, 10)}>{formatDate(date)}</time></>}
              </p>
            )}
            {content.summary && (
              <p className={`${COLUMN} mt-6 sm:mt-7 text-lg sm:text-[21px] leading-[1.5] font-semibold sm:text-pretty`}>
                {content.summary}
              </p>
            )}
          </header>

          {cover && (
            <img
              {...cover}
              className="block w-full max-w-[1552px] mx-auto mt-8 sm:mt-10 aspect-square sm:aspect-[2/1] lg:aspect-[5/2] object-cover"
            />
          )}

          {content.body?.length > 0 && (
            <div className="post-blocks mt-8 sm:mt-10">
              <Blocks bloks={content.body} />
            </div>
          )}

          {link && (
            <div className={`${COLUMN} mt-8 sm:mt-10`}>
              {link.embed && (
                <iframe
                  key={link.embed}
                  src={link.embed}
                  title="Post on LinkedIn"
                  loading="lazy"
                  allowFullScreen
                  className="block w-full h-[850px] sm:h-[900px] mb-5 border border-apple-border bg-white"
                />
              )}
              <a href={link.url} target="_blank" rel="noreferrer" className="inline-flex items-center min-h-[44px] text-[17px] text-apple-blue hover:underline underline-offset-4">
                {link.site === "LinkedIn" ? "View on LinkedIn" : `Read on ${link.site}`}
                <ArrowUpRight className="w-4 h-4 ml-1" />
              </a>
            </div>
          )}
        </article>

        {!preview && <Share title={title} />}

        {more.length > 0 && (
          <section className={`${WIDE} mt-14 sm:mt-20`}>
            <h2 className={`${ruled} mb-6 sm:mb-10 text-2xl sm:text-[32px]`}>Related content</h2>
            <PostCards posts={more} />
          </section>
        )}

        <p className={`${WIDE} mt-6 sm:mt-8`}>
          <a href={type === "project" ? "/projects" : "/projects#news"} className="inline-flex items-center min-h-[44px] text-[17px] text-apple-blue hover:underline underline-offset-4">
            {type === "project" ? "See all projects" : "See all news"}
            <ChevronRight className="w-4 h-4 ml-0.5" />
          </a>
        </p>
      </div>
    </main>
  );
}
