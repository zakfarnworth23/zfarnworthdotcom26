import React from "react";
import { imageProps } from "../storyblok.js";

const SIZE = 156; // three times what it is shown at

/** Who wrote a post, once "Written by" is chosen on it. */
export default function Byline({ author, className = "" }) {
  if (!author) return null;
  const face = imageProps({ filename: author.photo }, "52px");
  // Storyblok cuts its own pictures square, around the face.
  const square = face?.srcSet ? { src: `${face.src.split("/m/")[0]}/m/${SIZE}x${SIZE}/smart/filters:quality(85)` } : face && { src: face.src };
  return (
    <p className={`flex items-center gap-3.5 ${className}`}>
      {square && <img {...square} alt="" width="52" height="52" className="flex-none w-[52px] h-[52px] rounded-full object-cover bg-apple-bg" />}
      <span className="min-w-0 text-[16px] leading-[1.4] font-semibold">By <a href="/about" rel="author" className="hover:underline underline-offset-4">{author.name}</a></span>
    </p>
  );
}
