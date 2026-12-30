import React, { useContext, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { WIDE_PAGE } from "../layout.js";
import { usePhotoViewer } from "./PhotoViewer.jsx";
import PostCards, { PageType } from "./PostCards.jsx";
import { comingSoon, editable, formatDate, imageProps, linkUrl, typeNames } from "../storyblok.js";

const sectionTitle = "text-[32px] sm:text-[clamp(2.25rem,3.6vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.04em]";
const linkTo = (post) => ({ href: post.href, ...(!post.href.startsWith("/") && { target: "_blank", rel: "noreferrer" }) });
const useKind = (post) => {
  const said = useContext(PageType);
  return post.category?.name || (post.type !== said && (typeNames[post.type] || "News"));
};

// Whether a post is a project, or news in any of its forms.
const kind = (post) => (post.type === "project" ? "project" : "news");
const ofType = (items, type) => (type ? items.filter((post) => kind(post) === type) : items);

function About({ post }) {
  const label = [post.status || comingSoon(post.opens), useKind(post)].filter(Boolean).join(" · ");
  return (
    <p className="mt-2 text-[15px] text-apple-subtext">
      {label && <><span className="text-apple-blue">{label}</span> · </>}<time dateTime={post.date}>{formatDate(post.date)}</time>
    </p>
  );
}

// Pictures with the words underneath, three to a row. One on its own is large,
// with its words beside it, unless it is a `row` under a large one already.
function SmallStories({ posts, row }) {
  const alone = posts.length === 1 && !row;
  const columns = alone ? "" : "sm:grid-cols-2 lg:grid-cols-3";
  const sizes = alone ? "(min-width: 768px) 62vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw";
  return (
    <div className={`grid gap-10 sm:gap-x-8 sm:gap-y-12 ${columns}`}>
      {posts.map((post) => {
        const picture = imageProps(post.cover || post.coverPhone, sizes);
        return (
          <article key={post.id} className={`group relative ${alone && picture ? "md:grid md:grid-cols-[1.65fr_1fr] md:gap-10 lg:gap-16 md:items-center" : ""}`}>
            {picture && <img {...picture} loading="lazy" className={`w-full object-cover aspect-[3/2] ${alone ? "mb-6 md:mb-0 lg:aspect-[16/9]" : "mb-5"}`} />}
            <div>
              <h3 className={`${alone ? "text-[28px] sm:text-[clamp(1.75rem,3vw,3rem)] leading-[1.1] tracking-[-0.035em]" : "text-2xl leading-[1.18] tracking-[-0.02em]"} font-semibold text-balance break-words group-hover:underline decoration-2 underline-offset-4`}>
                <a {...linkTo(post)} className="after:absolute after:inset-0">{post.title}</a>
              </h3>
              {post.summary && <p className={`${alone ? "mt-4 sm:mt-5 text-[17px] sm:text-[21px]" : "mt-2.5 text-[17px] line-clamp-3"} leading-[1.45] text-apple-subtext`}>{post.summary}</p>}
              <About post={post} />
            </div>
          </article>
        );
      })}
    </div>
  );
}

// Without a title, `close` puts the posts right under the ones above.
const Section = ({ title, posts, style, close, blok = {} }) => (
  <section {...editable(blok)} className={`${WIDE_PAGE} ${title || !close ? "mt-10 sm:mt-14" : "mt-1.5"}`}>
    <h2 className={title ? `${sectionTitle} mb-4 sm:mb-6` : "sr-only"}>{title || "More"}</h2>
    {style === "feature" ? (
      <div className="grid gap-10 sm:gap-14">
        <SmallStories posts={posts.slice(0, 1)} />
        {posts.length > 1 && <SmallStories posts={posts.slice(1)} row />}
      </div>
    ) : style === "small" ? <SmallStories posts={posts} /> : <PostCards posts={posts} reveal={Boolean(title) && !blok._editable} />}
  </section>
);

// One large picture, with up to four small ones beside it.
function Pictures({ config }) {
  const all = config.pictures || [];
  const pictures = all.slice(0, 5);
  const { openAt, viewer } = usePhotoViewer(all);
  // Storyblok sends an empty link as one with no address.
  const { cached_url: page, url } = config.pictures_link || {};
  const link = (page || url) && linkUrl(config.pictures_link);
  return (
    <section className="safe-x mt-12 sm:mt-16 bg-apple-feature text-white">
      <div className={`${WIDE_PAGE} py-14 sm:py-20 grid lg:grid-cols-[1fr_1.7fr] gap-8 lg:gap-16 items-center`}>
        <div>
          <h2 className={sectionTitle}>{config.pictures_heading || "In pictures."}</h2>
          {config.pictures_text && <p className="mt-5 text-[19px] leading-[1.5] text-white/75">{config.pictures_text}</p>}
          {!link && all.length > 1 && (
            <button onClick={() => openAt(0)} className="mt-4 inline-flex items-center min-h-[44px] text-[19px] text-[#2997ff] hover:underline underline-offset-4">
              See the photos <ChevronRight className="w-5 h-5" />
            </button>
          )}
          {link && (
            <a href={link} className="mt-4 inline-flex items-center min-h-[44px] text-[19px] text-[#2997ff] hover:underline underline-offset-4">
              See the photos <ChevronRight className="w-5 h-5" />
            </a>
          )}
        </div>
        <div className={`grid gap-1.5 auto-rows-[40vw] sm:auto-rows-[200px] ${pictures.length > 1 ? "grid-cols-2" : ""} ${pictures.length > 3 ? "sm:grid-cols-[2fr_1fr_1fr]" : ""}`}>
          {pictures.map((asset, i) => {
            const big = !i && pictures.length !== 2;
            return (
              <button key={asset.id || i} onClick={() => openAt(i)} aria-label={`View photo ${i + 1} of ${all.length} full screen`} className={`cursor-zoom-in ${big && pictures.length > 1 ? "col-span-2" : ""} ${big && pictures.length > 3 ? "sm:col-span-1 sm:row-span-2" : ""} ${big && pictures.length < 4 ? "sm:row-span-2" : ""} ${i === 3 && pictures.length === 4 ? "col-span-2" : ""}`}>
                <img {...imageProps(asset, i ? "(min-width: 640px) 20vw, 50vw" : "(min-width: 640px) 40vw, 100vw")} loading="lazy" className="w-full h-full object-cover" />
              </button>
            );
          })}
        </div>
      </div>
      {viewer}
    </section>
  );
}

/** The line under the chosen button, which slides across to the next one. */
function Underline({ on }) {
  const line = useRef(null);
  useLayoutEffect(() => {
    const row = line.current.parentElement;
    const place = () => {
      const button = row.querySelector("[aria-pressed=true]");
      line.current.style.opacity = button ? 1 : 0;
      if (!button) return;
      line.current.style.width = `${button.offsetWidth}px`;
      line.current.style.transform = `translateX(${button.offsetLeft}px)`;
    };
    place();
    // The words change width when the lettering arrives, or the screen turns.
    const resize = new ResizeObserver(place);
    [...row.querySelectorAll("button")].forEach((button) => resize.observe(button));
    return () => resize.disconnect();
  }, [on]);
  return <span ref={line} aria-hidden="true" className="news-line absolute left-0 bottom-0 h-[2px] bg-current" />;
}

const NAMES = { news: "News", project: "Projects" };

/** What is being shown, as an address: /projects has one of its own. */
function addressOf({ type, category }) {
  const params = new URLSearchParams({ ...(type === "news" && { show: "news" }), ...(category && { category }) }).toString();
  return `${type === "project" ? "/projects" : "/news"}${params && `?${params}`}`;
}

/**
 * The page for news and projects together, which can be filtered. It arranges
 * itself from the newest posts; the "News page" in Storyblok (`config`) can
 * choose the main story, add sections and pictures. `items` are the posts to
 * list, and `posts` all those that can be chosen. It opens on one `type` of
 * post if given, and `onShow` hears when that changes.
 */
export default function NewsView({ config, items, posts, type: first = null, onShow }) {
  const types = Object.keys(NAMES).filter((type) => items.some((post) => kind(post) === type));
  const [shown, setShown] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const type = first || (params.get("show") === "news" && types.length > 1 ? "news" : null);
    const category = params.get("category");
    return { type, category: ofType(items, type).some((post) => post.category?.value === category) ? category : null };
  });
  // Set by the first choice made, so nothing moves when the page opens.
  const [move, setMove] = useState(null);
  // How many more posts have been asked for.
  const [extra, setExtra] = useState(0);
  const inType = ofType(items, shown.type);
  const categories = [
    ...new Map(inType.filter((post) => post.category).map(({ category }) => [category.value, category])).values(),
  ].sort((a, b) => a.name.localeCompare(b.name));
  // With one category covering everything there is nothing to choose between.
  const byCategory = categories.length > 1 || (categories.length === 1 && inType.some((post) => !post.category));
  const canFilter = types.length > 1 || byCategory;
  const choose = (change) => {
    const next = { ...shown, ...change };
    if (!ofType(items, next.type).some((post) => post.category?.value === next.category)) next.category = null;
    // Which way the posts come in from: the side of the button just pressed, or
    // from below for a category.
    const order = [null, ...types];
    setMove(next.type === shown.type ? "up" : order.indexOf(next.type) > order.indexOf(shown.type) ? "right" : "left");
    setShown(next);
    setExtra(0);
    onShow?.(next.type);
    // Not in the Storyblok editor, which has an address of its own.
    if (/^\/(news|projects)/.test(window.location.pathname)) window.history.replaceState(null, "", addressOf(next));
  };
  const filtered = shown.type || shown.category;
  const heading = `${shown.type ? NAMES[shown.type] : types.length > 1 ? "News & projects" : NAMES[types[0]] || "News"}.`;

  const find = (id) => posts.find((post) => post.id === id);
  const list = inType.filter((post) => !shown.category || post.category?.value === shown.category);
  const chosen = find(config?.lead);
  const lead = chosen && (!filtered || list.includes(chosen)) ? chosen : list[0];
  // Storyblok's sections are for the whole page, not for a part of it.
  const sections = (filtered ? [] : config?.sections || [])
    .map((blok) => ({ blok, posts: (blok.posts || []).map(find).filter(Boolean) }))
    .filter((section) => section.posts.length);
  const placed = new Set([lead?.id, ...sections.flatMap((section) => section.posts.map(({ id }) => id))]);
  const others = list.filter(({ id }) => !placed.has(id));
  // The main story has a row to itself, or is the first of the picture cards.
  // What doesn't fit above the sections goes below them.
  const beside = config?.layout === "beside";
  const top = beside && lead ? (sections.length ? 3 : others.length) : 0;
  // Four large cards and two rows of small ones, then more when asked for.
  const limit = (beside ? 9 : 10) + extra;
  const above = others.slice(0, Math.min(top, limit));
  const rest = others.slice(top, limit);

  return (
    <main className="safe-x pb-20 sm:pb-28">
      <div className={`${WIDE_PAGE} pt-10 sm:pt-14`}>
        <h1 className="text-[50px] sm:text-[clamp(4rem,6.4vw,6.5rem)] leading-[0.95] font-semibold tracking-[-0.05em]">
          <span className="block overflow-hidden -mb-[0.2em] pb-[0.2em]">
            <span key={heading} className={`block ${move ? "news-heading" : ""}`}>{heading}</span>
          </span>
        </h1>
        {canFilter && (
          <div className="news-tabs mt-7 sm:mt-9 -mx-4 px-4 sm:mx-0 sm:px-0 flex items-stretch justify-between gap-x-7 overflow-x-auto whitespace-nowrap shadow-[inset_0_-1px_0_rgb(var(--border))]">
            {types.length > 1 && (
              <div role="group" aria-label="Show" className="relative flex gap-x-7 sm:gap-x-9 text-[17px]">
                {[null, ...types].map((type) => (
                  <button key={type || "all"} onClick={() => choose({ type })} aria-pressed={shown.type === type} className={`flex-none min-h-[52px] transition-colors ${shown.type === type ? "font-semibold" : "text-apple-subtext hover:text-apple-text"}`}>
                    {type ? NAMES[type] : "All"}
                  </button>
                ))}
                <Underline on={shown.type} />
              </div>
            )}
            {byCategory && (
              <label className="relative flex-none flex items-center text-[17px]">
                <span className="sr-only">Topic</span>
                <select value={shown.category || ""} onChange={(event) => choose({ category: event.target.value || null })} className={`h-[52px] appearance-none bg-transparent pl-2 pr-6 text-right [text-align-last:right] cursor-pointer outline-none focus-visible:underline underline-offset-4 transition-colors ${shown.category ? "font-semibold" : "text-apple-subtext hover:text-apple-text"}`}>
                  <option value="">All topics</option>
                  {categories.map(({ value, name }) => <option key={value} value={value}>{name}</option>)}
                </select>
                <ChevronDown aria-hidden="true" strokeWidth={1.8} className="pointer-events-none absolute right-0 w-[18px] h-[18px] text-apple-subtext" />
              </label>
            )}
          </div>
        )}
      </div>

      {/* The heading already says which it is, so only the others are labelled. */}
      <PageType.Provider value={shown.type || "news"}>
      <div key={addressOf(shown)} className={move ? `news-swap from-${move}` : undefined}>
        <div className={`${WIDE_PAGE} mt-7 sm:mt-10`}>
          {lead ? <PostCards posts={[lead, ...above]} as="h2" /> : <p className="text-[21px] text-apple-subtext">There is nothing here yet.</p>}
        </div>
        {sections.map(({ blok, posts: picks }) => (
          <Section key={blok._uid} blok={blok} title={blok.heading} posts={picks} style={blok.style} />
        ))}
        {rest.length > 0 && <Section posts={rest} close={!sections.length} />}
        {others.length > limit && (
          <div className={`${WIDE_PAGE} mt-10 sm:mt-14 text-center`}>
            <button onClick={() => setExtra(extra + 6)} className="px-8 min-h-[52px] rounded-full text-[17px] font-medium text-white bg-apple-button hover:bg-apple-buttonHover transition-colors">
              Show more
            </button>
          </div>
        )}
        {!filtered && config?.pictures?.length > 0 && <Pictures config={config} />}
      </div>
      </PageType.Provider>
    </main>
  );
}
