import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { around, blockRow, personal, topRow } from "../../build/issue.js";

const table = (rows) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tbody>${rows}</tbody></table>`;

/** A small look at a month, drawn as the newsletter itself. */
const Small = ({ month, posts }) => {
  const html = useMemo(() => {
    const { theme, blocks } = personal(month.show());
    return table(topRow(undefined, theme) + blocks.map((block, at) => blockRow(block, posts, { theme, ...around(blocks, at) })).join(""));
  }, [month, posts]);
  return (
    <span aria-hidden="true" className="block relative overflow-hidden bg-white w-[160px] h-[236px] sm:w-[224px] sm:h-[330px] shadow-[0_4px_18px_rgb(0_0_0/0.16)] group-hover:shadow-[0_10px_30px_rgb(0_0_0/0.26)] transition-shadow">
      <span className="newsletter-page block absolute left-0 top-0 w-[640px] origin-top-left scale-[0.25] sm:scale-[0.35] text-left pointer-events-none text-[#1d1d1f]" dangerouslySetInnerHTML={{ __html: html }} />
    </span>
  );
};

/** The twelve months to start from. Open it with ref.current.open(). */
export default forwardRef(function Gallery({ months, posts, onUse }, ref) {
  const box = useRef(null);
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(null);
  const [problem, setProblem] = useState(false);
  const now = new Date().getMonth();
  useImperativeHandle(ref, () => ({
    open: () => {
      setShown(true);
      setProblem(false);
      box.current.showModal();
    },
  }));
  useEffect(() => {
    if (shown) box.current.querySelector("[data-now]")?.scrollIntoView({ block: "center" });
  }, [shown]);
  const use = async (month) => {
    setBusy(month.key);
    try {
      onUse(await month.use());
      box.current.close();
    } catch {
      setProblem(true);
    }
    setBusy(null);
  };
  return (
    <dialog ref={box} onClose={() => setShown(false)} onClick={(event) => event.target === box.current && box.current.close()} aria-labelledby="months" className="letter-sure m-auto p-0 w-[1040px] max-w-[calc(100vw-1.5rem)] h-[820px] max-h-[calc(100dvh-1.5rem)] rounded-3xl bg-apple-bg text-apple-text font-sans overflow-hidden">
      <div className="h-full flex flex-col">
        <div className="flex-none flex items-start justify-between gap-4 pl-5 sm:pl-8 pr-3 sm:pr-5 pt-5 sm:pt-7 pb-4">
          <div>
            <h2 id="months" className="text-[28px] sm:text-[36px] leading-none font-semibold tracking-[-0.045em]">Twelve months.</h2>
            <p role="status" className="mt-2.5 text-[15px] text-apple-subtext">{problem ? "That one didn't load. Please try again." : "Your newest posts drop in. It replaces what you have, and Undo brings that back."}</p>
          </div>
          <button type="button" onClick={() => box.current.close()} aria-label="Close" className="flex-none w-11 h-11 grid place-items-center rounded-full hover:bg-black/[0.06] dark:hover:bg-white/10"><X className="w-6 h-6" /></button>
        </div>
        <ul className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-8 pt-2 pb-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-7 justify-items-center">
          {shown && months.map((month, at) => (
            <li key={month.key} data-now={at === now ? "" : undefined}>
              <button type="button" onClick={() => use(month)} disabled={Boolean(busy)} className="group text-left disabled:opacity-60">
                <Small month={month} posts={posts} />
                <span className="mt-3 flex items-center gap-2 text-[16px] font-medium">{busy === month.key ? "Opening…" : month.name}{at === now && <span className="px-2 py-0.5 rounded-full text-[12px] text-white bg-apple-button">Now</span>}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
});
