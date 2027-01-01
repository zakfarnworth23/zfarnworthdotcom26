import React, { useLayoutEffect, useRef } from "react";
import { ArrowUpRight, Linkedin } from "lucide-react";
import { ukTime } from "./Countdown.jsx";
import Reveal from "./Reveal.jsx";
import { countOf } from "../series.js";
import { comingSoon, formatDate, imageProps, seeOn, typeNames } from "../storyblok.js";

// Screen widths, matching Tailwind's sm and lg.
const PHONE = "(max-width: 639.98px)";
const BELOW_LAPTOP = "(max-width: 1023.98px)";
const ALWAYS = "all";

// How the lead cards share the page, by how many there are, so that every row
// is full: tablets have two columns and laptops three. `square` says when a
// card is about as tall as it is wide, and so better with a square picture.
const layouts = {
  1: [{ span: "sm:col-span-2 lg:col-span-3", square: PHONE }],
  2: [{ span: "lg:col-span-2", square: BELOW_LAPTOP }, { span: "", square: ALWAYS }],
  3: [
    { span: "sm:col-span-2 lg:col-span-1", square: `${PHONE}, (min-width: 1024px)` },
    { span: "", square: ALWAYS },
    { span: "", square: ALWAYS },
  ],
  4: [
    { span: "lg:col-span-2", square: BELOW_LAPTOP },
    { span: "", square: ALWAYS },
    { span: "", square: ALWAYS },
    { span: "lg:col-span-2", square: BELOW_LAPTOP },
  ],
};

function Picture({ post, sizes, square }) {
  const phone = square && imageProps(post.coverPhone, sizes);
  const cover = imageProps(post.cover, sizes) || imageProps(post.coverPhone, sizes);
  return cover ? (
    <picture>
      {phone && <source media={square} srcSet={phone.srcSet || phone.src} sizes={sizes} />}
      <img
        {...cover}
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover motion-safe:group-hover:scale-[1.03] transition-transform duration-700"
      />
    </picture>
  ) : (
    // No cover picture: a plain panel with initials.
    <div aria-hidden="true" className="absolute inset-0 bg-[#0a3d8f] bg-gradient-to-t from-black/40 to-transparent to-80%">
      <span className="absolute top-5 right-6 sm:top-6 sm:right-7 text-[44px] sm:text-[56px] leading-none font-semibold tracking-[-0.06em] text-white/35">
        {post.site === "LinkedIn" ? <Linkedin className="w-11 h-11 sm:w-14 sm:h-14" /> : "ZF"}
      </span>
    </div>
  );
}

// Touch screens have no hover, so a tap is marked instead, and shows while the
// next page opens. It waits for the whole tap: marking the first touch made
// cards flash whenever a finger landed on one to scroll.
const press = {
  onClick: ({ currentTarget }) => {
    currentTarget.dataset.pressed = "";
    setTimeout(() => delete currentTarget.dataset.pressed, 900);
  },
};

// Darkens the picture while the card is pointed at, pressed or focused. On touch
// screens it is stronger and quicker, to be seen before the next page opens.
const HoverShade = () => (
  <div
    aria-hidden="true"
    className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/25 via-40% to-transparent opacity-0 group-hover:opacity-100 group-data-[pressed]:opacity-100 group-focus-within:opacity-100 transition-opacity duration-300 ease-in-out touch:from-black/80 touch:via-black/55 touch:duration-150"
  />
);

// News is labelled with its category if it has one; projects always say so.
// On the preview site it also says if visitors can't see it yet.
const labelOf = ({ type, category, status, opens, parts }) =>
  parts ? `Series · ${countOf(parts)}` : [status !== "Counting down" && comingSoon(opens), (type === "project" || !category) && (typeNames[type] || "News"), category?.name, status].filter(Boolean).join(" · ");

// The line under the label runs in from the edge of the card.
const Label = ({ post }) => (
  <p className="self-start pl-5 sm:pl-7 pb-3 border-b border-white/90 text-[13px] leading-tight font-medium uppercase tracking-[0.2em] text-white">
    {labelOf(post)}
  </p>
);

const isAway = ({ href }) => !href.startsWith("/");

// The date, and the site it came from if the post is a link.
const PostDate = ({ post }) => (
  <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
    {comingSoon(post.opens) ? `Opens ${ukTime(new Date(post.opens))}` : <time dateTime={post.date}>{formatDate(post.date)}</time>}
    {post.site && (
      <span className="inline-flex items-center gap-1 font-semibold">
        {post.site === "LinkedIn" && <Linkedin aria-hidden="true" className="w-4 h-4" />}
        {post.site}
        {isAway(post) && <ArrowUpRight aria-hidden="true" className="w-4 h-4" />}
      </span>
    )}
  </span>
);

// A line for each part of a series, bright once it is out.
const Progress = ({ out, total }) => (
  <div aria-hidden="true" className="mt-5 flex gap-1.5">
    {Array.from({ length: Math.min(total, 12) }, (_, i) => <span key={i} className={`h-[3px] flex-1 max-w-[120px] ${i < out ? "bg-white" : "bg-white/35"}`} />)}
  </div>
);

// Matches line-clamp-3 on the headlines below.
const HEADLINE_LINES = 3;

// A headline too long for its three lines ends on a whole word, where the
// browser alone would cut through the middle of one.
function WholeWords({ children: text }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const span = ref.current;
    const box = span.closest("h2, h3");
    const words = text.split(/\s+/);
    let lineHeight;
    // Counts real lines, with the browser's own cut-off switched off. Comparing
    // scrollHeight with clientHeight goes wrong with fonts such as Apple's,
    // whose letters are taller than the line: every headline looks too long.
    const fits = (count) => {
      span.textContent =
        count < words.length ? `${words.slice(0, count).join(" ").replace(/[\s,;:.&–—-]+$/, "")}…` : text;
      return Math.round(box.offsetHeight / lineHeight) <= HEADLINE_LINES;
    };
    const measure = () => {
      if (fits(words.length)) return;
      let low = 1;
      let high = words.length - 1;
      while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if (fits(middle)) low = middle;
        else high = middle - 1;
      }
      fits(low);
    };
    let width;
    const fit = () => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      lineHeight = parseFloat(getComputedStyle(box).lineHeight);
      box.style.display = "block";
      measure();
      box.style.display = "";
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    // Measure again if a web font arrives after the first look.
    let gone = false;
    document.fonts?.ready.then(() => {
      if (gone) return;
      width = undefined;
      fit();
    });
    return () => {
      gone = true;
      observer.disconnect();
    };
  }, [text]);
  return <span ref={ref} aria-hidden="true" />;
}

// The link covers the whole card. Screen readers get the full headline.
const CardLink = ({ post }) => (
  <a href={post.href} {...(isAway(post) && { target: "_blank", rel: "noreferrer" })} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:-outline-offset-[6px] focus-visible:after:outline-current" aria-label={post.title}>
    <WholeWords>{post.title}</WholeWords>
  </a>
);

function LeadCard({ post, as: Heading, square, className, style }) {
  return (
    <article {...press} style={style} className={`group relative isolate overflow-hidden flex flex-col justify-end text-white ${className}`}>
      <Picture post={post} square={square} sizes="(min-width: 1024px) 66vw, (min-width: 640px) 50vw, 100vw" />
      <HoverShade />
      {/* Shading follows the words, so they stay readable on a bright photo. */}
      <div className={`relative flex flex-col pt-28 ${post.cover || post.coverPhone ? "bg-gradient-to-t from-black/65 via-black/55 via-60% to-transparent" : ""}`}>
        <Label post={post} />
        <div className="px-5 sm:px-7 pt-5 pb-7 sm:pb-9">
          <Heading className="text-[26px] sm:text-[clamp(1.75rem,2.6vw,2.625rem)] leading-[1.14] font-semibold tracking-[-0.025em] break-words line-clamp-3 group-hover:underline group-data-[pressed]:underline decoration-2 underline-offset-4">
            <CardLink post={post} />
          </Heading>
          <p className="mt-4 text-sm tracking-[0.02em]"><PostDate post={post} /></p>
          {post.parts && <Progress {...post.parts} />}
        </div>
      </div>
    </article>
  );
}

function SmallCard({ post, as: Heading, className = "", style }) {
  return (
    <article {...press} style={style} className={`group relative flex flex-col bg-apple-bg ${className}`}>
      <div className="relative isolate overflow-hidden aspect-[8/5] flex flex-col justify-end pb-6">
        <Picture post={post} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
        <HoverShade />
        {(post.cover || post.coverPhone) && (
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/55 via-40% to-transparent to-80%" />
        )}
        <div className="relative flex flex-col"><Label post={post} /></div>
      </div>
      <div className="flex-1 flex flex-col px-5 sm:px-7 pt-6 pb-7">
        <Heading className="text-2xl sm:text-[26px] leading-[1.18] font-semibold tracking-[-0.02em] break-words line-clamp-3 group-hover:underline group-data-[pressed]:underline decoration-2 underline-offset-4">
          <CardLink post={post} />
        </Heading>
        <p className="mt-2.5 text-sm tracking-[0.02em] text-apple-subtext"><PostDate post={post} /></p>
        {post.summary && <p className="mt-4 text-[17px] leading-[1.45] text-apple-subtext line-clamp-2">{post.summary}</p>}
        <p aria-hidden="true" className="mt-auto pt-8 flex items-center gap-2.5 text-[15px] font-semibold text-apple-blue">
          {isAway(post) ? seeOn(post.site) : comingSoon(post.opens) ? "See the countdown" : post.parts ? "Start the series" : "Read more"}
          <svg viewBox="0 0 10 14" className="h-3 motion-safe:group-hover:translate-x-1 transition-transform"><path d="M0 0l10 7-10 7z" fill="currentColor" /></svg>
        </p>
      </div>
    </article>
  );
}

/**
 * Posts as picture cards: the newest four large, any others smaller below.
 * `reveal` makes them rise in as they scroll into view.
 */
export default function PostCards({ posts, as = "h3", reveal = false }) {
  const lead = posts.slice(0, 4);
  const others = posts.slice(4);
  const Grid = reveal ? Reveal : "div";
  return (
    <>
      <Grid className="grid sm:grid-cols-2 lg:grid-cols-3 gap-1.5 auto-rows-[minmax(92vw,auto)] sm:auto-rows-[minmax(46vw,auto)] lg:auto-rows-[minmax(clamp(22rem,30vw,32rem),auto)]">
        {lead.map((post, i) => (
          <LeadCard
            key={post.href}
            post={post}
            as={as}
            square={layouts[lead.length][i].square}
            className={`${layouts[lead.length][i].span} ${reveal ? "reveal-item" : ""}`}
            style={reveal ? { transitionDelay: `${i * 80}ms` } : undefined}
          />
        ))}
      </Grid>
      {others.length > 0 && (
        <Grid className="mt-10 sm:mt-14 pt-10 sm:pt-14 border-t border-apple-border grid sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
          {others.map((post, i) => (
            <SmallCard
              key={post.href}
              post={post}
              as={as}
              className={reveal ? "reveal-item" : ""}
              style={reveal ? { transitionDelay: `${(i % 3) * 80}ms` } : undefined}
            />
          ))}
        </Grid>
      )}
    </>
  );
}
