import React, { useState } from "react";
import { choose, useConsent } from "../consent.js";

/**
 * Content from another site in a frame. Until visitors allow it, nothing is
 * requested from that site; a message with a button takes its place.
 */
export default function Embed({ site, what, title, src, frame, className = "" }) {
  const { choice } = useConsent();
  const [shownOnce, setShownOnce] = useState(false);

  if (choice === "allowed" || shownOnce) {
    return <iframe key={src} src={src} title={title} loading="lazy" allow="fullscreen; picture-in-picture" allowFullScreen className={`block w-full ${frame} ${className}`} />;
  }
  return (
    <div className={`min-h-[260px] flex flex-col items-center justify-center px-6 py-10 text-center bg-apple-bg border border-apple-border ${className}`}>
      <p className="text-[21px] font-semibold tracking-[-0.015em]">{what} from {site}</p>
      <p className="mt-2 max-w-[440px] text-[15px] leading-[1.45] text-apple-subtext">
        {site} can set cookies when this loads, so it&apos;s waiting for your OK.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2">
        <button onClick={() => setShownOnce(true)} className="px-6 min-h-[44px] rounded-full text-[15px] font-medium text-white bg-apple-button hover:bg-apple-buttonHover transition-colors">
          Show this {what.toLowerCase()}
        </button>
        <button onClick={() => choose("allowed")} className="min-h-[44px] text-[15px] text-apple-blue hover:underline underline-offset-4">
          Always allow
        </button>
      </div>
    </div>
  );
}
