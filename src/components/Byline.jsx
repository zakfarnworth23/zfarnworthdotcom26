import React from "react";
import { about } from "virtual:posts";
import { imageProps } from "../storyblok.js";

/**
 * Who wrote a post, from "About page" in Storyblok, where it is switched on. The
 * editor gives `saved`, that page as it is now, as it may not be published yet.
 */
export default function Byline({ saved, className = "" }) {
  const from = saved || about;
  if (!from?.byline) return null;
  const { author_name: name = "", author_line: line, author_photo: photo } = from;
  const face = imageProps(photo, "52px");
  const size = 156;
  // Cut square around the face, unless it has a focus point of its own.
  const square = face?.srcSet && !photo.focus ? { ...face, src: `${photo.filename}/m/${size}x${size}/smart/filters:quality(85)`, srcSet: undefined, width: size, height: size } : face;
  return (
    <p className={`flex items-center gap-3.5 ${className}`}>
      {square && <img {...square} alt="" className="flex-none w-[52px] h-[52px] rounded-full object-cover bg-apple-bg" />}
      <span className="min-w-0 text-[16px] leading-[1.4]">
        <span className="block font-semibold">By <a href="/about" rel="author" className="hover:underline underline-offset-4">{name.trim() || "Zak Farnworth"}</a></span>
        {line && <span className="block text-[15px] text-apple-subtext">{line}</span>}
      </span>
    </p>
  );
}
