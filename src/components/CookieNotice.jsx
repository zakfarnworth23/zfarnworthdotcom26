import React, { useEffect, useRef } from "react";
import { choose, useConsent } from "../consent.js";

/** Asks once whether content from other sites may load. */
export default function CookieNotice() {
  const { choice, asking } = useConsent();
  const heading = useRef(null);

  // Opened from the footer or the cookies page: take the keyboard there too.
  useEffect(() => {
    if (asking) heading.current?.focus();
  }, [asking]);

  if (choice && !asking) return null;
  // Both answers look the same, so neither is pushed.
  const button =
    "flex-1 sm:flex-none px-6 min-h-[44px] rounded-full text-[15px] font-medium text-white bg-apple-button hover:bg-apple-buttonHover transition-colors";
  return (
    <section
      aria-labelledby="cookie-title"
      className="cookie-notice fixed z-30 inset-x-3 sm:inset-x-auto sm:right-6 sm:w-[420px] p-5 sm:p-6 rounded-[20px] bg-apple-card text-apple-text border border-apple-border shadow-[0_12px_48px_rgba(0,0,0,0.28)]"
    >
      <h2 id="cookie-title" ref={heading} tabIndex={-1} className="text-[19px] font-semibold tracking-[-0.015em] outline-none">
        Cookies
      </h2>
      <p className="mt-2 text-[15px] leading-[1.45] text-apple-subtext">
        This site sets no cookies of its own. Some posts include content from LinkedIn, YouTube or Vimeo, which can.
        It only loads if you allow it.{" "}
        <a href="/cookies" className="text-apple-blue underline underline-offset-2">
          More about cookies
        </a>
      </p>
      <div className="mt-4 flex gap-2.5">
        <button onClick={() => choose("refused")} className={button}>Reject</button>
        <button onClick={() => choose("allowed")} className={button}>Allow</button>
      </div>
    </section>
  );
}
