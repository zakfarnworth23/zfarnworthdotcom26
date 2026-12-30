import React, { useContext, useLayoutEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { WIDE_PAGE } from "../layout.js";
import { ukTime } from "./Countdown.jsx";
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

// On phones pictures run from edge to edge, all of them alike.
const EDGE = "-mx-4 sm:mx-0";

/** A story over its picture: the main one, or a `small` one beside it. */
function Lead({ post, alone, small, above }) {
  const sizes = alone ? "100vw" : small ? "(min-width: 1024px) 33vw, 100vw" : "(min-width: 1024px) 66vw, 100vw";
  const picture = imageProps(post.cover, sizes) || imageProps(post.coverPhone, sizes);
  const phone = imageProps(post.coverPhone, sizes);
  const soon = comingSoon(post.opens);
  const label = [post.status || soon, useKind(post)].filter(Boolean).join(" · ");
  return (
    <article style={{ "--above": above }} className={`group relative isolate overflow-hidden ${small ? "min-h-[100vw] sm:min-h-[380px] lg:min-h-[200px]" : "min-h-[112vw] sm:min-h-[560px] lg:min-h-[clamp(400px,calc(100svh-var(--above)),760px)]"} flex flex-col justify-end text-white bg-[#0a3d8f]`}>
      {picture && (
        <picture>
          {phone && <source media="(max-width: 639.98px)" srcSet={phone.srcSet || phone.src} sizes={sizes} />}
          <img {...picture} {...(small ? { loading: "lazy" } : { fetchpriority: "high" })} className="absolute inset-0 -z-10 w-full h-full object-cover motion-safe:group-hover:scale-[1.02] transition-transform duration-700" />
        </picture>
      )}
      <div className={`flex flex-col ${small ? "pt-16" : "pt-28"} bg-gradient-to-t from-black/80 via-black/55 via-55% to-transparent`}>
        {label && <p className={`self-start pl-5 ${small ? "sm:pl-7" : "sm:pl-9"} pb-3 border-b border-white/90 text-[13px] leading-tight font-medium uppercase tracking-[0.2em]`}>
          {label}
        </p>}
        <div className={`px-5 pt-6 ${small ? "sm:px-7 pb-7" : "sm:px-9 pb-8 sm:pb-10"}`}>
          <h2 className={`max-w-[24ch] ${small ? "text-[28px] sm:text-[clamp(1.6rem,2.1vw,2.25rem)]" : "text-[34px] sm:text-[clamp(2.5rem,3.7vw,3.5rem)]"} leading-[1.07] font-semibold tracking-[-0.035em] text-balance break-words group-hover:underline decoration-2 underline-offset-4`}>
            <a {...linkTo(post)} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:-outline-offset-[6px]">{post.title}</a>
          </h2>
          {post.summary && !small && <p className="mt-4 max-w-[600px] text-[17px] sm:text-[19px] leading-[1.5] text-white/90 line-clamp-3">{post.summary}</p>}
          <p className="mt-5 text-[15px]">
            {soon ? `Opens ${ukTime(new Date(post.opens))}` : <time dateTime={post.date}>{formatDate(post.date)}</time>}
          </p>
        </div>
      </div>
    </article>
  );
}

function About({ post }) {
  const label = [post.status || comingSoon(post.opens), useKind(post)].filter(Boolean).join(" · ");
  return (
    <p className="mt-2 text-[15px] text-apple-subtext">
      {label && <><span className="text-apple-blue">{label}</span> · </>}<time dateTime={post.date}>{formatDate(post.date)}</time>
    </p>
  );
}

const LatestList = ({ posts }) => (
  <section>
    <h2 className="text-[28px] leading-tight font-semibold tracking-[-0.03em]">Latest.</h2>
    <ul className="mt-2">
      {posts.map((post) => (
        <li key={post.id} className="group relative py-5 border-b border-apple-border last:border-0 flex items-start justify-between gap-5">
          <div className="min-w-0">
          <h3 className="text-[21px] sm:text-[23px] leading-[1.22] font-semibold tracking-[-0.02em] text-balance break-words">
            <a {...linkTo(post)} className="after:absolute after:inset-0 group-hover:underline decoration-2 underline-offset-4">{post.title}</a>
          </h3>
          <About post={post} />
          </div>
          {(post.cover || post.coverPhone) && <img {...imageProps(post.cover || post.coverPhone, "110px")} alt="" loading="lazy" className="flex-none w-[96px] sm:w-[110px] aspect-square object-cover" />}
        </li>
      ))}
    </ul>
  </section>
);

const SmallStories = ({ posts }) => (
  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-10 sm:gap-x-8 sm:gap-y-12">
    {posts.map((post) => {
      const picture = imageProps(post.cover || post.coverPhone, "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw");
      return (
        <article key={post.id} className="group relative">
          {picture && <img {...picture} loading="lazy" className="mb-5 w-full aspect-[3/2] object-cover" />}
          <h3 className="text-2xl leading-[1.18] font-semibold tracking-[-0.02em] text-balance break-words group-hover:underline decoration-2 underline-offset-4">
            <a {...linkTo(post)} className="after:absolute after:inset-0">{post.title}</a>
          </h3>
          {post.summary && <p className="mt-2.5 text-[17px] leading-[1.45] text-apple-subtext line-clamp-3">{post.summary}</p>}
          <About post={post} />
        </article>
      );
    })}
  </div>
);

// Without a title, `close` puts the posts right under the ones above.
const Section = ({ title, posts, small, close, blok = {} }) => (
  <section {...editable(blok)} className={`${WIDE_PAGE} ${title || !close ? "mt-16 sm:mt-24" : "mt-1.5"}`}>
    <h2 className={title ? `${sectionTitle} mb-6 sm:mb-10` : "sr-only"}>{title || "More"}</h2>
    {small ? <SmallStories posts={posts} /> : <div className={EDGE}><PostCards posts={posts} reveal={!blok._editable} /></div>}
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
    <section className="safe-x mt-16 sm:mt-24 bg-apple-feature text-white">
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
    onShow?.(next.type);
    // Not in the Storyblok editor, which has an address of its own.
    if (/^\/(news|projects)/.test(window.location.pathname)) window.history.replaceState(null, "", addressOf(next));
  };
  const filtered = shown.type || shown.category;
  const heading = `${shown.type ? NAMES[shown.type] : types.length > 1 ? "News & projects" : NAMES[types[0]] || "News"}.`;

  const find = (id) => posts.find((post) => post.id === id);
  const lead = find(config?.lead) || items[0];
  const sections = (config?.sections || [])
    .map((blok) => ({ blok, posts: (blok.posts || []).map(find).filter(Boolean) }))
    .filter((section) => section.posts.length);
  const placed = new Set([lead?.id, ...sections.flatMap((section) => section.posts.map(({ id }) => id))]);
  // Beside the main story go the newest posts that aren't in a section, unless
  // it has been given the full width. Then they go underneath, with the rest.
  const latest = config?.layout === "wide" ? [] : items.filter(({ id }) => !placed.has(id)).slice(0, 4);
  latest.forEach(({ id }) => placed.add(id));
  // One or two would leave a list looking bare, so they are shown as pictures.
  const few = latest.length === 1 || latest.length === 2;
  const rest = items.filter(({ id }) => !placed.has(id));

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
            <div role="group" aria-label="Show" className="relative flex gap-x-7 sm:gap-x-9 text-[17px]">
              {(types.length > 1 ? [null, ...types] : [shown.type]).map((type) => (
                <button key={type || "all"} onClick={() => choose({ type, ...(types.length > 1 ? {} : { category: null }) })} aria-pressed={types.length > 1 ? shown.type === type : !shown.category} className={`flex-none min-h-[52px] transition-colors ${(types.length > 1 ? shown.type === type : !shown.category) ? "font-semibold" : "text-apple-subtext hover:text-apple-text"}`}>
                  {types.length > 1 && type ? NAMES[type] : "All"}
                </button>
              ))}
              <Underline on={`${shown.type} ${shown.category}`} />
            </div>
            {byCategory && (
              <div role="group" aria-label="About" className="flex items-center gap-x-2 text-[15px]">
                {categories.map(({ value, name }) => {
                  const on = shown.category === value;
                  return (
                    <button key={value} onClick={() => choose({ category: on ? null : value })} aria-pressed={on} className={`flex-none px-4 min-h-[36px] rounded-full border transition-colors ${on ? "bg-apple-text text-apple-page border-apple-text" : "border-apple-border text-apple-subtext hover:text-apple-text hover:border-apple-text"}`}>
                      {name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* The heading already says which it is, so only the others are labelled. */}
      <PageType.Provider value={shown.type || "news"}>
      <div key={addressOf(shown)} className={move ? `news-swap from-${move}` : undefined}>
      {filtered ? (
        <div className={`${WIDE_PAGE} mt-8 sm:mt-12`}>
          <div className={EDGE}><PostCards posts={inType.filter((post) => !shown.category || post.category?.value === shown.category)} as="h2" /></div>
        </div>
      ) : (
        <>
          {lead ? (
            <div className={`${WIDE_PAGE} mt-7 sm:mt-10 grid ${few ? "gap-1.5" : "gap-10 lg:gap-14"} ${latest.length ? "lg:grid-cols-[2fr_1fr]" : ""}`}>
              {/* What is above it on the page, so that its headline shows without scrolling. */}
              <div className={`grid ${EDGE}`}>
                <Lead post={lead} alone={!latest.length} above={canFilter ? "20.5rem" : "15rem"} />
              </div>
              {few && (
                <div className={`${EDGE} grid gap-1.5 ${latest.length > 1 ? "sm:grid-cols-2 lg:grid-cols-1" : ""}`}>
                  {latest.map((post) => <Lead key={post.id} post={post} small />)}
                </div>
              )}
              {latest.length > 2 && <LatestList posts={latest} />}
            </div>
          ) : (
            <p className={`${WIDE_PAGE} mt-10 text-[21px] text-apple-subtext`}>There is nothing here yet.</p>
          )}
          {sections.map(({ blok, posts: picks }) => (
            <Section key={blok._uid} blok={blok} title={blok.heading} posts={picks} small={blok.style === "small"} />
          ))}
          {rest.length > 0 && <Section posts={rest} close={!sections.length && !(latest.length > 2)} />}
          {config?.pictures?.length > 0 && <Pictures config={config} />}
        </>
      )}
      </div>
      </PageType.Provider>
    </main>
  );
}
