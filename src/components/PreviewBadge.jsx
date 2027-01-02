import React from "react";

const notes = {
  Draft: "This post is a draft. Visitors can't see it.",
  Scheduled: "This post is scheduled. Visitors can't see it yet.",
  "Counting down": "Visitors see a countdown until this post opens.",
  Expired: "This post has expired. Visitors can't see it any more.",
  Changed: "This post has changes that aren't published yet.",
};

/** A reminder, on the preview site only, that this is not the live site. */
export default function PreviewBadge() {
  if (!window.__content) return null;
  const { status, content } = window.__content.stories?.[window.location.pathname.replace(/\/$/, "")] || {};
  return (
    <p className="preview-badge fixed z-30 left-3 sm:left-6 max-w-[calc(100vw-24px)] px-3.5 py-2 bg-[#ffd60a] text-black text-[13px] leading-snug font-semibold shadow-[0_4px_20px_rgba(0,0,0,0.35)] pointer-events-none">
      Preview{status && <span className="font-medium"> · {content.component === "web_page" ? notes[status].replace("post", "page") : notes[status]}</span>}
    </p>
  );
}
