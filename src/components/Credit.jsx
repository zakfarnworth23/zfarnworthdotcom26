import React from "react";

/**
 * Who took a photo, in its bottom right corner: the Copyright box of the photo in
 * Storyblok. What it goes in has to be `relative`.
 */
export default function Credit({ photo, className = "" }) {
  const name = photo?.copyright?.trim();
  return name && photo.filename ? (
    <span className={`absolute right-0 bottom-0 max-w-[85%] px-2.5 py-2 bg-black/75 text-white text-right text-[12px] leading-[1.25] font-medium tracking-[0.01em] break-words pointer-events-none ${className}`}>
      <span className="sr-only">Photo: </span>{name}
    </span>
  ) : null;
}
