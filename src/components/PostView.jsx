import React, { useState } from "react";
import { ChevronRight, Facebook, Linkedin, Mail } from "lucide-react";
import Blocks, { COLUMN, Cover, LinkedPost, WIDE } from "./Blocks.jsx";
import Countdown, { ukTime, useArrived } from "./Countdown.jsx";
import PostCards from "./PostCards.jsx";
import { SeriesParts, SeriesStrip } from "./Series.jsx";
import posts, { categories, seriesNames } from "virtual:posts";
import { partsOf, placeOf, together } from "../series.js";
import { editable, expiresAt, formatDate, goLiveAt, opensAt, postType, readLink } from "../storyblok.js";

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
function related(href, type, category, series) {
  const score = (post) =>
    (category && post.category?.value === category ? 2 : 0) +
    ((post.type === "project") === (type === "project") ? 1 : 0);
  // The other parts of its own series have a list to themselves.
  return together(posts.filter((post) => post.href !== href && !(series && post.series?.value === series)))
    .sort((a, b) => score(b) - score(a))
    .slice(0, 3);
}

const ruled = "pb-4 border-b border-apple-text/40 font-semibold tracking-[-0.025em] leading-[1.15] break-words";

/**
 * A whole post: title, date, summary, cover picture, design blocks, then share
 * links and related posts. The Storyblok editor shows it with `preview`, and with
 * `series` as { name, parts }, drafts included.
 */
export default function PostView({ story, preview = false, series = null }) {
  const { content } = story;
  const type = postType(story);
  const link = readLink(content.link);
  // The LinkedIn and Cover image blocks place the post's own link and cover.
  // Without them, the cover goes above the blocks and the link below.
  const has = (name) => content.body?.some(({ component }) => component === name);
  const hidden = (blok) => content.cover_on_cards_only && blok.component === "cover";
  const body = content.body?.filter((blok) => !hidden(blok)).map((blok) => {
    if (blok.component === "linkedin" && !blok.link) return { ...blok, link: content.link };
    if (blok.component === "cover") return { ...blok, image: content.cover, phoneImage: content.cover_phone };
    return blok;
  });
  const goLive = goLiveAt(content);
  const expires = expiresAt(content);
  const opens = opensAt(content);
  const arrived = useArrived(opens);
  const [peeked, setPeeked] = useState(false);
  const counting = !arrived && !peeked;
  const mine = preview || window.__content;
  const date = content.date || story.date || goLive?.toISOString() || story.first_published_at;
  const category = categories[content.category];
  const title = content.title || story.name;
  const href = `/${story.full_slug}`;
  const seriesName = series?.name || seriesNames[content.series];
  // In the editor, this post goes by what is in it now, rather than when last saved.
  const others = (series?.parts || posts).filter((post) => !preview || post.href !== href);
  const parts = seriesName ? partsOf(others, content.series, { href, title, series: { value: content.series, at: placeOf(content, date || story.created_at, story.first_published_at || story.created_at) } }) : [];
  const at = parts.findIndex((part) => part.href === href);
  const more = related(href, type, content.category, seriesName && content.series);

  return (
    <main className="safe-x">
      <div className="px-4 lg:px-16 pt-8 sm:pt-14 pb-14 sm:pb-24">
        <article {...editable(content)}>
          <header>
            {preview && (goLive > Date.now() || expires) && (
              <p className={`${WIDE} mb-6 px-4 py-3 bg-apple-button text-white text-[15px]`}>
                {goLive > Date.now() && `${opens ? "Counts down in public until" : "Hidden until"} ${ukTime(goLive)}. `}
                {expires && `${expires > Date.now() ? "Comes off the site" : "Came off the site"} on ${ukTime(expires)}. `}
                {expires && goLive >= expires && "It expires before it goes live, so it will never show. "}
                UK time, once published. Visitors don&apos;t see this note.
              </p>
            )}
            {seriesName && <SeriesStrip name={seriesName} parts={parts} at={at} />}
            <h1 className={`${WIDE} ${ruled} text-[28px] sm:text-[clamp(2.25rem,3.6vw,3.25rem)]`}>{title}</h1>
            {((date && !counting) || category) && (
              <p className="mt-7 sm:mt-10 text-center text-[15px] text-apple-subtext">
                {category &&
                  (type === "project" ? (
                    category
                  ) : (
                    <a href={`/news?category=${encodeURIComponent(content.category)}`} className="text-apple-blue hover:underline underline-offset-4">
                      {category}
                    </a>
                  ))}
                {date && !counting && category && " · "}
                {date && !counting && <>Published <time dateTime={date.slice(0, 10)}>{formatDate(date)}</time></>}
              </p>
            )}
            {content.summary && (
              <p className={`${COLUMN} mt-6 sm:mt-7 text-[19px] sm:text-[23px] lg:text-[21px] leading-[1.5] font-semibold sm:text-pretty`}>
                {content.summary}
              </p>
            )}
          </header>

          {counting && (
            <div className={`${WIDE} mt-8 sm:mt-10`}>
              <Countdown
                time={opens}
                label="Opens"
                image={content.cover}
                className="min-h-[52svh] sm:min-h-[60svh]"
                onPeek={mine ? () => setPeeked(true) : undefined}
              />
            </div>
          )}

          {!counting && (content.cover?.filename || content.cover_phone?.filename) && !content.cover_on_cards_only && !has("cover") && (
            <div className="mt-8 sm:mt-10">
              <Cover blok={{ image: content.cover, phoneImage: content.cover_phone }} />
            </div>
          )}

          {!counting && content.body?.length > 0 && (
            <div className="post-blocks mt-8 sm:mt-10">
              <Blocks bloks={body} />
            </div>
          )}

          {!counting && link && !has("linkedin") && (
            <div className="mt-8 sm:mt-10">
              <LinkedPost link={link} />
            </div>
          )}
        </article>

        {!preview && <Share title={title} />}

        {parts.length > 1 && <SeriesParts name={seriesName} parts={parts} at={at} />}

        {more.length > 0 && (
          <section className={`${WIDE} mt-14 sm:mt-20`}>
            <h2 className={`${ruled} mb-6 sm:mb-10 text-2xl sm:text-[32px]`}>Related content</h2>
            <PostCards posts={more} reveal={!preview} />
          </section>
        )}

        <p className={`${WIDE} mt-6 sm:mt-8`}>
          <a href={type === "project" ? "/projects" : "/news"} className="inline-flex items-center min-h-[44px] text-[17px] text-apple-blue hover:underline underline-offset-4">
            {type === "project" ? "See all projects" : "See all news"}
            <ChevronRight className="w-4 h-4 ml-0.5" />
          </a>
        </p>
      </div>
    </main>
  );
}
