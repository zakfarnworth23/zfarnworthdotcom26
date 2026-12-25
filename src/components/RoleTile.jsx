import React, { useState } from "react";

const PHONE_HIGHLIGHTS = 6;

// The current role spans the full width in black; earlier roles sit side by side.
// On phones the longer earlier lists start collapsed.
export default function RoleTile({ id, exp, featured }) {
  const [expanded, setExpanded] = useState(false);
  const collapsible = !featured && exp.highlights.length > PHONE_HIGHLIGHTS;

  return (
    <article
      id={id}
      className={`tile-rise scroll-mt-16 rounded-[28px] px-6 py-9 sm:p-12 xl:p-16 ${
        featured ? "xl:col-span-2 bg-apple-feature text-white" : "bg-apple-bg text-apple-text"
      }`}
    >
      <p
        className={`text-[15px] sm:text-[17px] font-medium ${
          featured ? "text-[#a1a1a6]" : "text-apple-subtext"
        }`}
      >
        <span className="whitespace-nowrap">{exp.period}</span>{" "}
        <span className="whitespace-nowrap">· {exp.status}</span>
      </p>

      <h3
        className={`mt-4 font-semibold text-balance ${
          featured
            ? "text-[clamp(2.75rem,8.4vw,9.25rem)] leading-[1] tracking-[-0.045em]"
            : "text-[clamp(2.25rem,3.9vw,4rem)] leading-[1.05] tracking-[-0.035em]"
        }`}
      >
        {exp.role}
      </h3>

      <div
        className={
          featured
            ? "mt-5 lg:mt-10 lg:grid lg:grid-cols-2 lg:gap-8 lg:items-start"
            : "mt-4"
        }
      >
        <p
          className={`font-semibold tracking-tight leading-tight ${
            featured
              ? "text-2xl sm:text-[32px] text-[#2997ff]"
              : "text-xl sm:text-2xl text-apple-blue"
          }`}
        >
          {exp.company}
        </p>

        <p
          className={`mt-5 text-lg sm:text-[21px] leading-[1.4] text-pretty max-w-[600px] ${
            featured ? "lg:mt-0 text-[#a1a1a6]" : "text-apple-subtext"
          }`}
        >
          {exp.description}
        </p>
      </div>

      <ul
        className={`mt-9 sm:mt-16 grid gap-x-5 sm:gap-x-8 ${
          featured ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-1 sm:grid-cols-2"
        }`}
      >
        {exp.highlights.map((item, i) => (
          <li
            key={item}
            className={`border-t py-3.5 sm:py-4 text-base sm:text-[17px] break-words leading-snug ${
              collapsible && !expanded && i >= PHONE_HIGHLIGHTS ? "hidden sm:block" : ""
            } ${
              featured ? "border-white/20 font-medium" : "border-apple-border"
            }`}
          >
            {item}
          </li>
        ))}
      </ul>

      {collapsible && (
        <button
          onClick={() => setExpanded((open) => !open)}
          aria-expanded={expanded}
          aria-label={`${expanded ? "Show fewer" : "Show all"} highlights for ${exp.role}`}
          className="sm:hidden mt-3 w-full min-h-[48px] rounded-full bg-black/[0.06] dark:bg-white/10 text-[17px] font-medium text-apple-blue"
        >
          {expanded ? "Show less" : `Show all ${exp.highlights.length}`}
        </button>
      )}
    </article>
  );
}
