import React from "react";

/**
 * Where a photo is from, in its bottom right corner: its Source box in Storyblok,
 * or its Copyright box if that is empty. What it goes in has to be `relative`.
 */
export default function Credit({ photo, className = "" }) {
  const name = photo?.source?.trim() || photo?.copyright?.trim();
  return name && photo.filename ? (
    <span className={`absolute right-0 bottom-0 max-w-[85%] px-2.5 py-2 bg-black/75 text-white text-right text-[12px] leading-[1.25] font-medium tracking-[0.01em] break-words pointer-events-none ${className}`}>
      <span className="sr-only">Image source: </span>{name}
    </span>
  ) : null;
}
