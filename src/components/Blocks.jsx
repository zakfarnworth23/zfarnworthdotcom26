import React, { useState } from "react";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import Code from "./Code.jsx";
import Credit from "./Credit.jsx";
import Countdown, { useArrived } from "./Countdown.jsx";
import Embed from "./Embed.jsx";
import { BigQuote, Compare, InShort, PhotoCard, Questions, Steps } from "./Features.jsx";
import { seeOn } from "../storyblok.js";
import { usePhotoViewer } from "./PhotoViewer.jsx";
import NextTime from "./NextTime.jsx";
import Numbers from "./Numbers.jsx";
import PostRow from "./PostRow.jsx";
import RichText from "./RichText.jsx";
import { editable, imageProps, linkUrl, readLink, safeUrl, unlocksAt } from "../storyblok.js";

// The design blocks available in the Storyblok editor. Their fields are
// defined in storyblok/components.js; keep the two in step.

// The full width of the page, and the central column that text sits in.
export const WIDE = "max-w-[1552px] mx-auto";
// Phones and tablets use all of it for text too.
export const COLUMN = "lg:max-w-[var(--column,760px)] mx-auto";
const textSizes = { small: "prose-small", large: "prose-large" };

// An empty picture shows a prompt in the Storyblok editor and nothing on the
// site. Only content loaded for the editor is marked `_editable`.
function Picture({ blok, asset = blok.image, sizes, className = "" }) {
  const props = imageProps(asset, sizes);
  if (!props && !blok._editable) return null;
  return props ? (
    <img {...props} loading="lazy" className={`block w-full h-auto ${className}`} />
  ) : (
    <div className={`aspect-video grid place-items-center bg-apple-bg text-apple-subtext ${className}`}>
      Choose an image
    </div>
  );
}

const Headline = ({ blok }) => (
  <h2 className={`${COLUMN} text-[26px] sm:text-[34px] leading-[1.15] font-semibold tracking-[-0.025em] text-balance`}>
    {blok.text || "Headline"}
  </h2>
);

const Text = ({ blok }) => (
  <div className={COLUMN}>
    <RichText doc={blok.content} className={textSizes[blok.size]} />
  </div>
);

const CodeSnippet = ({ blok }) => {
  // Only the Storyblok editor marks blocks `_editable`.
  if (!blok.code?.trim() && !blok._editable) return null;
  return (
    <div className={COLUMN}>
      <Code code={blok.code?.trim() ? blok.code : "Paste your code here"} language={blok.language} title={blok.title} numbers={blok.numbers} />
      {blok.caption && <p className="mt-3 text-sm text-apple-subtext">{blok.caption}</p>}
    </div>
  );
};

const Quote = ({ blok }) => blok.look === "big" ? <BigQuote blok={blok} /> : (
  <figure className={`${COLUMN} py-2 sm:py-4`}>
    <div aria-hidden="true" className="h-9 sm:h-11 text-[88px] sm:text-[104px] leading-[0.95] font-bold text-apple-blue">“</div>
    <blockquote className="mt-3 text-[26px] sm:text-[32px] leading-[1.25] font-medium tracking-[-0.02em] text-balance">
      {blok.text}
    </blockquote>
    {blok.by && <figcaption className="mt-4 text-[17px] text-apple-subtext">{blok.by}</figcaption>}
  </figure>
);

// Opens a picture full screen. In the Storyblok editor a click picks the block
// instead, so it stays a plain picture there.
const Enlarge = ({ blok, onOpen, label = "View photo full screen", children }) =>
  blok._editable ? children : <button onClick={onOpen} aria-label={label} className="block w-full cursor-zoom-in">{children}</button>;

const Image = ({ blok }) => {
  const { openAt, viewer } = usePhotoViewer([blok.image]);
  const picture = <Picture blok={blok} sizes={blok.wide ? "100vw" : "(min-width: 800px) 760px, 100vw"} />;
  return (
    <figure className={blok.wide ? WIDE : COLUMN}>
      <div className="relative">
        {blok.image?.filename ? <Enlarge blok={blok} onOpen={() => openAt(0)} label={blok.image.alt ? `View full screen: ${blok.image.alt}` : undefined}>{picture}</Enlarge> : picture}
        <Credit photo={blok.image} />
      </div>
      {blok.caption && <figcaption className="mt-3 text-sm text-apple-subtext">{blok.caption}</figcaption>}
      {viewer}
    </figure>
  );
};

/**
 * The post's cover picture as a wide banner. Phones show the one made for them
 * if there is one; otherwise wide pictures whole and tall ones cropped square.
 */
export function Cover({ blok }) {
  const phone = imageProps(blok.phoneImage);
  const cover = imageProps(blok.image) || phone;
  if (cover) {
    const shape = !phone && +cover.width > +cover.height ? "aspect-auto" : "aspect-square";
    return (
      <div className={`relative ${WIDE}`}>
        <picture>
          {phone && <source media="(max-width: 639.98px)" srcSet={phone.srcSet || phone.src} sizes="100vw" />}
          <img {...cover} className={`block w-full ${shape} sm:aspect-[2/1] lg:aspect-[5/2] object-cover`} />
        </picture>
        {phone && <Credit photo={blok.phoneImage} className={cover === phone ? "" : "sm:hidden"} />}
        {cover !== phone && <Credit photo={blok.image} className={phone ? "hidden sm:block" : ""} />}
      </div>
    );
  }
  // Only the Storyblok editor marks blocks `_editable`.
  return blok._editable ? (
    <div className={`${WIDE} aspect-[5/2] grid place-items-center bg-apple-bg text-apple-subtext px-6 text-center`}>
      Choose the Cover image in the post&apos;s own settings
    </div>
  ) : null;
}

function Gallery({ blok }) {
  const photos = (blok.images || []).filter(({ filename }) => filename);
  const { openAt, viewer } = usePhotoViewer(photos);
  return (
  <>
  <ul
    tabIndex={0}
    aria-label="Photo gallery"
    className="gallery flex gap-4 sm:gap-5 overflow-x-auto pb-3"
  >
    {photos.map((asset, i) => (
      <li key={asset.id || i} className="relative flex-none w-[84%] sm:w-[62%] lg:w-[46%]">
        <Enlarge blok={blok} onOpen={() => openAt(i)} label={`View photo ${i + 1} of ${photos.length} full screen${asset.alt ? `: ${asset.alt}` : ""}`}>
          <Picture blok={blok} asset={asset} sizes="(min-width: 1024px) 46vw, 84vw" className="aspect-[3/2] object-cover" />
        </Enlarge>
        <Credit photo={asset} />
      </li>
    ))}
  </ul>
  {viewer}
  </>
  );
}

function embedUrl(url = "") {
  const youtube = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/))([\w-]{6,})/);
  if (youtube) return `https://www.youtube-nocookie.com/embed/${youtube[1]}`;
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : null;
}

/** Holds a video back until its "Unlocks at" time, then shows it by itself. */
function Unlock({ blok, children }) {
  const time = unlocksAt(blok);
  const arrived = useArrived(time);
  const [peeked, setPeeked] = useState(false);
  if (arrived || peeked) return children;
  const mine = blok._editable || window.__content;
  return <Countdown time={time} label="Unlocks" className="aspect-video" onPeek={mine ? () => setPeeked(true) : undefined} />;
}

function Video({ blok }) {
  const embed = embedUrl(blok.url);
  const frame = "block w-full aspect-video bg-black";
  return (
    <figure className={COLUMN}>
      <Unlock blok={blok}>
        {embed ? (
          <Embed
            site={embed.includes("vimeo") ? "Vimeo" : "YouTube"}
            what="Video"
            title={blok.caption || "Video"}
            src={embed}
            frame="aspect-video bg-black"
          />
        ) : (
          <video src={safeUrl(blok.url)} controls playsInline preload="metadata" className={frame} />
        )}
      </Unlock>
      {blok.caption && <figcaption className="mt-3 text-sm text-apple-subtext">{blok.caption}</figcaption>}
    </figure>
  );
}

const MEDIA = "https://downloads.farnworth.org.uk/embed/";

/** The media's name on the server, from the name, its address or its embed code. */
function mediaSlug(text = "") {
  const name = text.includes("/embed/") ? text.split("/embed/")[1].split(/[?#"'\s]/)[0] : text.trim();
  const slug = name.replace(/^\/+|\/+$/g, "");
  return /^[\w-]+(?:[./][\w-]+)*$/.test(slug) ? slug : null;
}

/** Media from the site's own server, so it needs no cookie choice first. */
function Media({ blok }) {
  const slug = mediaSlug(blok.slug);
  // Only the Storyblok editor marks blocks `_editable`.
  if (!slug && !blok._editable) return null;
  return (
    <figure className={blok.wide ? WIDE : COLUMN}>
      <Unlock blok={blok}>
        {slug ? (
          <iframe
            key={slug}
            src={MEDIA + slug}
            title={blok.title || blok.caption || "Media"}
            loading="lazy"
            allow="fullscreen; picture-in-picture"
            allowFullScreen
            className="block w-full aspect-video border-0"
          />
        ) : (
          <div className="aspect-video grid place-items-center bg-apple-bg text-apple-subtext px-6 text-center">
            {blok.slug ? "That slug isn't right. Copy it from your media server" : "Type the slug from your media server"}
          </div>
        )}
      </Unlock>
      {blok.caption && <figcaption className="mt-3 text-sm text-apple-subtext">{blok.caption}</figcaption>}
    </figure>
  );
}

/** A LinkedIn post shown in full, or a plain link to any other page. */
export const LinkedPost = ({ link }) => (
  <div className={COLUMN}>
    {link.embed && (
      <Embed
        site="LinkedIn"
        what="Post"
        title="Post on LinkedIn"
        src={link.embed}
        frame="h-[850px] sm:h-[900px] border border-apple-border bg-white"
        className="mb-5"
      />
    )}
    <a href={link.url} target="_blank" rel="noreferrer" className="inline-flex items-center min-h-[44px] text-[17px] text-apple-blue hover:underline underline-offset-4">
      {seeOn(link.site)}
      <ArrowUpRight className="w-4 h-4 ml-1" />
    </a>
  </div>
);

function LinkedIn({ blok }) {
  const link = readLink(blok.link);
  if (link) return <LinkedPost link={link} />;
  // Only the Storyblok editor marks blocks `_editable`.
  return blok._editable ? (
    <div className={`${COLUMN} aspect-video grid place-items-center bg-apple-bg text-apple-subtext px-6 text-center`}>
      Paste a LinkedIn address here, or in the Link box
    </div>
  ) : null;
}

const Split = ({ blok }) => (
  <div className={`max-w-[1100px] mx-auto grid md:grid-cols-2 gap-8 md:gap-14 items-center`}>
    <div className={`relative ${blok.flip ? "md:order-2" : ""}`}>
      <Picture blok={blok} sizes="(min-width: 768px) 50vw, 100vw" />
      <Credit photo={blok.image} />
    </div>
    <div>
      {blok.heading && (
        <h2 className="mb-4 text-[26px] sm:text-[30px] leading-[1.15] font-semibold tracking-[-0.025em] text-balance">
          {blok.heading}
        </h2>
      )}
      <RichText doc={blok.text} />
    </div>
  </div>
);

const Specs = ({ blok }) => (
  <div className={`${COLUMN} bg-apple-feature text-white px-6 py-8 sm:p-10`}>
    <h2 className="text-[26px] sm:text-[30px] leading-tight font-semibold tracking-[-0.025em]">
      {blok.title || "Built with"}
    </h2>
    <ul className="mt-6 sm:mt-8 grid grid-cols-2 gap-x-5 sm:gap-x-8">
      {(blok.items || "").split("\n").filter((item) => item.trim()).map((item, i) => (
        <li key={i} className="border-t border-white/20 py-3.5 sm:py-4 text-base sm:text-[17px] font-medium leading-snug break-words">
          {item}
        </li>
      ))}
    </ul>
  </div>
);

const Button = ({ blok }) => {
  const href = linkUrl(blok.link);
  const external = href?.startsWith("http") && { target: "_blank", rel: "noreferrer" };
  return blok.quiet ? (
    <a href={href} {...external} className="inline-flex items-center min-h-[48px] text-apple-blue hover:underline underline-offset-4">
      {blok.label || "Link"}
      <ChevronRight className="w-4 h-4 ml-0.5" />
    </a>
  ) : (
    <a href={href} {...external} className="inline-flex items-center px-6 min-h-[48px] text-white bg-apple-button hover:bg-apple-buttonHover rounded-full transition-colors">
      {blok.label || "Button"}
    </a>
  );
};

const Buttons = ({ blok }) => (
  <div className={`${COLUMN} flex flex-wrap items-center gap-x-8 gap-y-3 text-[17px]`}>
    <Blocks bloks={blok.items} />
  </div>
);

const blocks = {
  headline: Headline,
  text: Text,
  code: CodeSnippet,
  quote: Quote,
  image: Image,
  cover: Cover,
  gallery: Gallery,
  video: Video,
  media: Media,
  linkedin: LinkedIn,
  split: Split,
  specs: Specs,
  in_short: InShort,
  compare: Compare,
  steps: Steps,
  numbers: Numbers,
  next_time: NextTime,
  questions: Questions,
  photo_card: PhotoCard,
  post_row: PostRow,
  buttons: Buttons,
  button: Button,
};

export default function Blocks({ bloks = [] }) {
  return bloks.map((blok) => {
    const Block = blocks[blok.component];
    return Block ? (
      <div key={blok._uid} data-block={blok.component} data-space={blok.space || undefined} {...editable(blok)}>
        <Block blok={blok} />
      </div>
    ) : null;
  });
}
