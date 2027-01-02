import React, { useMemo, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { wordsOf } from "./blocks.js";
import LetterPreview from "./LetterPreview.jsx";
import { blue, plain } from "./Shell.jsx";

const day = (date) => new Date(date).toLocaleDateString("en-GB", { dateStyle: "long" });
// The first line after "Dear …".
const begins = (blocks) => wordsOf(blocks).split("\n").map((line) => line.trim()).filter(Boolean)[1] || "";

/** Looks back at the letters that were sent. */
export default function Sent({ letters, signature, onPdf, making, problem, onUse, onDelete }) {
  const [chosen, setChosen] = useState(null);
  const [sure, setSure] = useState(false);
  const one = letters.find(({ id }) => id === chosen);
  // On a laptop there is always one beside the list.
  const shown = one || letters[0];
  const person = useMemo(() => shown && { name: shown.name, email: shown.email, date: new Date(shown.date) }, [shown]);
  const choose = (id) => {
    setChosen(id);
    setSure(false);
  };
  if (!letters.length) {
    return (
      <main className="flex-1 min-h-0 grid place-items-center px-6 text-center">
        <div>
          <h2 className="text-[30px] sm:text-[36px] leading-tight font-semibold tracking-[-0.035em]">No letters yet.</h2>
          <p className="mt-3 max-w-[420px] text-[17px] leading-[1.5] text-apple-subtext">The ones you send from now on will be kept here, on this device. Earlier ones are in your Sent Items.</p>
        </div>
      </main>
    );
  }
  return (
    <main className="flex-1 min-h-0 lg:grid lg:grid-cols-2">
      <div className={`h-full overflow-y-auto overscroll-contain px-4 sm:px-8 lg:px-11 py-6 lg:py-9 ${one ? "hidden lg:block" : ""}`}>
        <h2 className="text-[30px] sm:text-[36px] leading-tight font-semibold tracking-[-0.035em]">Sent letters.</h2>
        <ul className="mt-5 border-t border-apple-border">
          {letters.map(({ id, name, date, blocks }) => (
            <li key={id} className="border-b border-apple-border">
              <button type="button" onClick={() => choose(id)} aria-current={shown.id === id || undefined} className="group w-full py-4 text-left lg:aria-[current]:shadow-[inset_3px_0_0_#0066cc] lg:aria-[current]:pl-4 transition-[padding]">
                <span className="flex items-baseline justify-between gap-4">
                  <span className="min-w-0 truncate text-[17px] font-semibold group-hover:text-apple-blue">{name}</span>
                  <span className="flex-none text-[14px] text-apple-subtext">{day(date)}</span>
                </span>
                <span className="block mt-0.5 truncate text-[15px] text-apple-subtext">{begins(blocks)}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-[14px] leading-[1.5] text-apple-subtext">Kept on this device only. The copies in your Sent Items are the real record.</p>
      </div>
      <div className={`h-full overflow-y-auto overscroll-contain bg-[#e9e9ee] dark:bg-black ${one ? "" : "hidden lg:block"}`}>
        <div className="letter-sheets mx-auto px-4 lg:px-6 pt-4 lg:pt-6 pb-10">
          <button type="button" onClick={() => choose(null)} className="lg:hidden mb-2 -ml-1 inline-flex items-center min-h-[44px] text-[16px] font-medium text-apple-blue"><ChevronLeft className="w-5 h-5" />All letters</button>
          <div className="mb-5 flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={() => onUse(shown)} className={`${blue} h-11 px-5 text-[15px]`}>Use again</button>
            <button type="button" onClick={() => onPdf(shown)} disabled={making} className={`${plain} h-11 px-5 text-[15px] bg-apple-card`}>{making ? "Making…" : "Download PDF"}</button>
            <button type="button" onClick={() => (sure ? (onDelete(shown.id), choose(null)) : setSure(true))} className="h-11 px-3 text-[15px] font-medium text-[#c5221f] dark:text-[#ff6b63]">{sure ? "Yes, delete it" : "Delete"}</button>
          </div>
          {problem && <p role="alert" className="mb-4 px-4 py-3 rounded-xl text-[15px] font-medium bg-[#fdecea] text-[#8a1c12]">{problem}</p>}
          <LetterPreview person={person} blocks={shown.blocks} head={shown.head} signature={shown.signed ? signature : null} />
        </div>
      </div>
    </main>
  );
}
