import React from "react";
import { ChevronRight } from "lucide-react";
import RichText from "./RichText.jsx";
import { editable, imageProps, linkUrl, safeUrl } from "../storyblok.js";

// The design blocks available in the Storyblok editor. Their fields are
// defined in storyblok/components.js; keep the two in step.

const WIDE = "max-w-[1552px] mx-auto";
// In line with the title, but narrower so lines stay comfortable to read.
const COLUMN = "max-w-[1000px]";
const textSizes = { small: "prose-small", large: "prose-large" };

function Picture({ asset, sizes, className = "" }) {
  const props = imageProps(asset, sizes);
  return props ? (
    <img {...props} loading="lazy" className={`block w-full h-auto rounded-[20px] sm:rounded-[28px] ${className}`} />
  ) : (
    <div className={`aspect-video grid place-items-center rounded-[20px] sm:rounded-[28px] bg-apple-bg text-apple-subtext ${className}`}>
      Choose an image
    </div>
  );
}

const Headline = ({ blok }) => (
  <h2 className={`${WIDE} text-[clamp(2.25rem,5.4vw,4.75rem)] leading-[1.05] font-semibold tracking-[-0.035em] text-balance`}>
    {blok.text || "Headline"}
  </h2>
);

const Text = ({ blok }) => (
  <div className={WIDE}>
    <RichText doc={blok.content} className={`max-w-[42em] ${textSizes[blok.size] || ""}`} />
  </div>
);

const Quote = ({ blok }) => (
  <figure className={`${WIDE} py-4 sm:py-8`}>
    <blockquote className="text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.2] font-semibold tracking-[-0.025em] text-balance">
      “{blok.text}”
    </blockquote>
    {blok.by && <figcaption className="mt-5 text-[17px] text-apple-subtext">{blok.by}</figcaption>}
  </figure>
);

const Image = ({ blok }) => (
  <figure className={WIDE}>
    <div className={blok.wide ? "" : COLUMN}>
      <Picture asset={blok.image} sizes={blok.wide ? "100vw" : "(min-width: 1100px) 1000px, 100vw"} />
    </div>
    {blok.caption && <figcaption className="mt-3 text-sm text-apple-subtext">{blok.caption}</figcaption>}
  </figure>
);

const Gallery = ({ blok }) => (
  <ul
    tabIndex={0}
    aria-label="Photo gallery"
    className="gallery flex gap-4 sm:gap-5 overflow-x-auto pb-3"
  >
    {(blok.images || []).map((asset, i) => (
      <li key={asset.id || i} className="flex-none w-[84%] sm:w-[62%] lg:w-[46%]">
        <Picture asset={asset} sizes="(min-width: 1024px) 46vw, 84vw" className="aspect-[3/2] object-cover" />
      </li>
    ))}
  </ul>
);

function embedUrl(url = "") {
  const youtube = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/))([\w-]{6,})/);
  if (youtube) return `https://www.youtube-nocookie.com/embed/${youtube[1]}`;
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : null;
}

function Video({ blok }) {
  const embed = embedUrl(blok.url);
  const frame = "block w-full aspect-video rounded-[20px] sm:rounded-[28px] bg-black";
  return (
    <figure className={WIDE}>
      {embed ? (
        <iframe src={embed} title={blok.caption || "Video"} loading="lazy" allow="fullscreen; picture-in-picture" className={frame} />
      ) : (
        <video src={safeUrl(blok.url)} controls playsInline preload="metadata" className={frame} />
      )}
      {blok.caption && <figcaption className="mt-3 text-sm text-apple-subtext">{blok.caption}</figcaption>}
    </figure>
  );
}

const Split = ({ blok }) => (
  <div className={`${WIDE} grid md:grid-cols-2 gap-8 md:gap-14 items-center`}>
    <Picture asset={blok.image} sizes="(min-width: 768px) 50vw, 100vw" className={blok.flip ? "md:order-2" : ""} />
    <div>
      {blok.heading && (
        <h2 className="mb-4 text-[clamp(1.75rem,3.2vw,2.75rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">
          {blok.heading}
        </h2>
      )}
      <RichText doc={blok.text} />
    </div>
  </div>
);

const Specs = ({ blok }) => (
  <div className={`${WIDE} rounded-[28px] bg-apple-feature text-white px-6 py-9 sm:p-12`}>
    <h2 className="text-[clamp(1.75rem,3.2vw,2.75rem)] leading-tight font-semibold tracking-[-0.03em]">
      {blok.title || "Built with"}
    </h2>
    <ul className="mt-8 sm:mt-10 grid grid-cols-2 lg:grid-cols-4 gap-x-5 sm:gap-x-8">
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
  <div className={`${WIDE} flex flex-wrap items-center gap-x-8 gap-y-3 text-[17px]`}>
    <Blocks bloks={blok.items} />
  </div>
);

const blocks = {
  headline: Headline,
  text: Text,
  quote: Quote,
  image: Image,
  gallery: Gallery,
  video: Video,
  split: Split,
  specs: Specs,
  buttons: Buttons,
  button: Button,
};

export default function Blocks({ bloks = [] }) {
  return bloks.map((blok) => {
    const Block = blocks[blok.component];
    return Block ? (
      <div key={blok._uid} data-block={blok.component} {...editable(blok)}>
        <Block blok={blok} />
      </div>
    ) : null;
  });
}
