import React from "react";
import Blocks, { WIDE } from "./Blocks.jsx";
import Credit from "./Credit.jsx";
import { addressProblem, pageTitle } from "../own-page.js";
import { editable, imageProps } from "../storyblok.js";

const big = "text-[44px] sm:text-[clamp(3.5rem,6vw,6rem)] leading-[1] font-semibold tracking-[-0.045em] text-balance break-words";
const intro = "mt-4 sm:mt-6 max-w-[820px] text-[20px] sm:text-[26px] leading-[1.4] sm:text-pretty";

/** The top of the page: the title on a large photo if there is one, or on its own. */
function Top({ title, content }) {
  const phone = imageProps(content.photo_phone);
  const photo = imageProps(content.photo) || phone;
  if (!photo) {
    return (
      <header className="px-4 lg:px-16 pt-10 sm:pt-16">
        <div className={WIDE}>
          <h1 className={big}>{title}</h1>
          {content.intro && <p className={`${intro} text-apple-subtext`}>{content.intro}</p>}
        </div>
      </header>
    );
  }
  return (
    <header className="relative isolate overflow-hidden flex items-end min-h-[min(125vw,78svh)] sm:min-h-[clamp(440px,68svh,760px)] bg-black text-white">
      <picture>
        {phone && <source media="(max-width: 639.98px)" srcSet={phone.srcSet || phone.src} sizes="100vw" />}
        <img {...photo} className="absolute inset-0 -z-20 w-full h-full object-cover" />
      </picture>
      {/* Shading follows the words, so they stay readable on a bright photo. */}
      <div className="w-full px-4 lg:px-16 pt-32 pb-9 sm:pb-14 bg-gradient-to-t from-black/75 via-black/50 via-60% to-transparent">
        <div className={WIDE}>
          <h1 className={big}>{title}</h1>
          {content.intro && <p className={intro}>{content.intro}</p>}
        </div>
      </div>
      <Credit photo={content.photo} />
    </header>
  );
}

/** A page put together from blocks in Storyblok. In the editor, `preview` adds notes only Zak sees. */
export default function PageView({ page, preview = false }) {
  const { content } = page;
  const problem = preview && addressProblem(page.full_slug);
  const body = content.body || [];
  return (
    <main className="safe-x" {...editable(content)}>
      {problem && <p className="px-4 lg:px-16 py-4 bg-[#ffd60a] text-black text-[17px] font-medium">{problem}</p>}
      <Top title={pageTitle(page)} content={content} />
      <div className="px-4 lg:px-16 pt-10 sm:pt-16 pb-16 sm:pb-28">
        <div className="post-blocks page-blocks"><Blocks bloks={body} /></div>
        {preview && !body.length && <p className={`${WIDE} py-16 px-6 text-center bg-apple-bg text-apple-subtext text-[17px]`}>Press the plus under Design blocks to add your first one.</p>}
      </div>
    </main>
  );
}
