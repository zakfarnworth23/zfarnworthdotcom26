import React from "react";

const label = "text-[12px] leading-none font-medium uppercase tracking-[0.2em] text-[#b9cdf3]";

/** The blue band above the menu while the new site is being finished. */
export default function RenovationNotice() {
  return (
    <aside aria-label="Site notice" className="renovation renovation-notice safe-x text-white">
      <div className="max-w-[1680px] mx-auto px-4 sm:px-10 lg:px-16 py-[18px] sm:py-6 sm:flex sm:items-center sm:justify-between sm:gap-12">
        <div>
          <p className={label}>Under renovation</p>
          <p className="mt-2 text-xl sm:text-[26px] leading-[1.2] font-light">The finishing touches are going in.</p>
        </div>
        <p className="mt-3 sm:mt-0 flex-none flex sm:block items-baseline gap-3 sm:text-right">
          <span className={label}>New site opens</span>
          <time dateTime="2026-12-31" className="sm:block sm:mt-2 text-base sm:text-[26px] leading-[1.2] font-medium sm:font-light">
            31 December 2026
          </time>
        </p>
      </div>
    </aside>
  );
}
