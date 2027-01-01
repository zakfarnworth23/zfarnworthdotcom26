import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft } from "lucide-react";
import { personal } from "../../build/issue.js";
import { blue, plain } from "../letter/Shell.jsx";
import Tabs from "../letter/Tabs.jsx";
import { Inbox } from "./Style.jsx";

/** One part of the page. `done` is true, false for a problem, or a number. */
const Step = ({ done, title, aside, children }) => (
  <li className="py-6 border-t border-apple-border grid grid-cols-[32px_minmax(0,1fr)] gap-x-4">
    <span aria-hidden="true" className={`w-8 h-8 grid place-items-center rounded-full text-[15px] font-semibold ${done === true ? "bg-[#1f8a4c] text-white" : done === false ? "bg-[#c5221f] text-white" : "bg-black/[0.07] dark:bg-white/[0.14]"}`}>
      {done === true ? <Check className="w-[18px] h-[18px]" strokeWidth={3} /> : done === false ? "!" : done}
    </span>
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 min-h-8">
        <h2 className="text-[18px] font-semibold tracking-[-0.02em]">{title}</h2>
        {aside}
      </div>
      {children}
    </div>
  </li>
);
const note = "mt-1 text-[15px] leading-normal text-apple-subtext";

/** The newsletter as it arrives, on a phone or a laptop. */
function Arrives({ html }) {
  const [size, setSize] = useState("phone");
  const box = useRef(null);
  const [room, setRoom] = useState({ width: 400, height: 600 });
  useEffect(() => {
    const watch = new ResizeObserver(([{ contentRect: { width, height } }]) => setRoom({ width, height }));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  // Laid out at its true width, and then made to fit.
  const [wide, most] = size === "phone" ? [390, 340] : [720, 9999];
  const scale = Math.min(most, room.width) / wide;
  return (
    <aside aria-label="How it arrives" className="hidden lg:flex flex-col min-h-0 px-8 py-5 bg-[#e8e8ed]">
      <div className="flex-none self-center text-[#1d1d1f]"><Tabs label="Show it as on a" options={{ phone: "Phone", laptop: "Laptop" }} value={size} onChange={setSize} /></div>
      <div ref={box} className="mt-5 flex-1 min-h-0">
        <div style={{ width: wide * scale }} className={`mx-auto h-full overflow-hidden bg-white ${size === "phone" ? "rounded-[34px] ring-8 ring-[#1d1d1f]" : "shadow-[0_6px_30px_rgb(0_0_0/0.12)]"}`}>
          <iframe title="How it arrives" sandbox="allow-popups" srcDoc={html} style={{ width: wide, height: room.height / scale, transform: `scale(${scale})` }} className="block origin-top-left border-0" />
        </div>
      </div>
    </aside>
  );
}

/** Everything between finishing a newsletter and sending it, on one page. */
export default function SendPage({ issue, ready, usual, html, problems, waiting, looking, people, user, tested, testing, toJoiners, progress, error, onBack, onFix, onLook, onChange, onTest, onJoiners, onSend }) {
  const [changing, setChanging] = useState(false);
  const shown = useMemo(() => personal(ready, "Zak"), [ready]);
  const busy = Boolean(progress);
  const count = `${people} ${people === 1 ? "person" : "people"}`;
  const blocked = problems.length > 0 || waiting.length > 0 || !people;
  const button = (
    <button type="button" onClick={onSend} disabled={blocked || busy || testing} className={`${blue} w-full lg:w-auto h-[54px] px-9 text-[17px]`}>
      {busy ? `Sent to ${progress.done} of ${progress.total}` : people ? `Send to ${count}` : "Nobody to send to yet"}
    </button>
  );
  return (
    <>
      <header className="safe-x flex-none border-b border-apple-border">
        <div className="h-[60px] lg:h-[68px] px-3 lg:px-4 flex items-center">
          <button type="button" onClick={onBack} disabled={busy} className="inline-flex items-center gap-1 min-h-[44px] px-2 text-[16px] font-medium text-apple-blue hover:underline underline-offset-4 disabled:opacity-40"><ChevronLeft className="w-5 h-5" />Back to the design</button>
        </div>
      </header>
      <main className="flex-1 min-h-0 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.62fr)] overflow-y-auto lg:overflow-hidden">
        <div className="lg:h-full lg:overflow-y-auto">
          <div className="max-w-[720px] mx-auto px-4 sm:px-10 pt-7 sm:pt-10 pb-10">
            <h1 className="text-[40px] sm:text-[52px] leading-none font-semibold tracking-[-0.05em]">{busy ? "Sending…" : "Ready to send?"}</h1>
            <ol inert={busy ? "" : undefined} className={`mt-7 border-b border-apple-border transition-opacity ${busy ? "opacity-50" : ""}`}>
              <Step done title="How it looks in an inbox" aside={<button type="button" onClick={() => setChanging(!changing)} aria-expanded={changing} className="min-h-[32px] text-[15px] font-medium text-apple-blue hover:underline underline-offset-4">{changing ? "Done" : "Change"}</button>}>
                <div className="mt-3 p-4 flex gap-3.5 rounded-2xl bg-apple-bg border border-apple-border">
                  <span aria-hidden="true" className="flex-none w-10 h-10 grid place-items-center rounded-full bg-[#0a3d8f] text-white text-[14px] font-semibold">ZF</span>
                  <div className="min-w-0 flex-1 text-[15.5px] leading-snug">
                    <p className="flex justify-between gap-3 font-semibold">Zak Farnworth<span className="text-[13.5px] font-normal text-apple-subtext">Now</span></p>
                    <p className="font-semibold truncate">{shown.subject}</p>
                    <p className="text-[14.5px] text-apple-subtext line-clamp-2">{shown.preview}</p>
                  </div>
                </div>
                {changing && <div className="mt-5"><Inbox issue={issue} usual={usual} first={ready.preview} onChange={onChange} /></div>}
              </Step>
              <Step done={problems.length === 0} title={problems.length ? (problems.length === 1 ? "One thing to fix" : `${problems.length} things to fix`) : "Everything’s filled in"}>
                {problems.length ? (
                  <ul className="mt-2">
                    {problems.map(({ id, message }, at) => (
                      <li key={at} className="flex items-center justify-between gap-5 text-[15px] leading-normal">
                        <span className="py-1.5 min-w-0 break-words">{message}</span>
                        <button type="button" onClick={() => onFix(id)} className="flex-none min-h-[44px] font-medium text-apple-blue hover:underline underline-offset-4">Fix it</button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={note}>Every link, post and picture is in place.</p>
                )}
              </Step>
              {waiting.length > 0 && (
                <Step done={false} title={waiting.length === 1 ? "Waiting for a post to be published" : "Waiting for posts to be published"} aside={<button type="button" onClick={onLook} disabled={looking} className={`${plain} h-11 px-5 text-[15px]`}>{looking ? "Looking…" : "Check again"}</button>}>
                  <ul className="mt-2">
                    {waiting.map(({ id, message }, at) => (
                      <li key={at} className="flex items-center justify-between gap-5 text-[15px] leading-normal">
                        <span className="py-1.5 min-w-0 break-words">{message}</span>
                        <button type="button" onClick={() => onFix(id)} className="flex-none min-h-[44px] font-medium text-apple-blue hover:underline underline-offset-4">Change it</button>
                      </li>
                    ))}
                  </ul>
                  <p className={note}>Publish it in Storyblok, give your website a few minutes, then check again. You can still send yourself a test, and its links to drafts open on your preview site.</p>
                </Step>
              )}
              <Step done={tested || 3} title={tested ? "Your test is on its way" : "Try it on yourself"} aside={<button type="button" onClick={onTest} disabled={problems.length > 0 || testing} className={`${plain} h-11 px-5 text-[15px]`}>{testing ? "Sending…" : tested ? "Send another" : "Send me a test"}</button>}>
                <p className={note}>{tested ? `Look for it at ${user}.` : "Have a look on your phone first."}</p>
              </Step>
              <Step
                done={4}
                title={people ? `${count} will get it` : "Nobody has joined yet"}
                aside={
                  <button type="button" role="switch" aria-checked={toJoiners} aria-label="Send it to people who join later this month too" onClick={() => onJoiners(!toJoiners)} className="min-h-[32px]">
                    <span aria-hidden="true" className={`block w-[50px] h-[30px] p-[3px] rounded-full transition-colors ${toJoiners ? "bg-[#1f8a4c]" : "bg-black/20 dark:bg-white/25"}`}><span className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${toJoiners ? "translate-x-5" : ""}`} /></span>
                  </button>
                }
              >
                <p className={note}>{toJoiners ? "And anyone who joins later this month, as soon as they confirm." : "People who join later this month won't get it."}</p>
              </Step>
            </ol>
            {error && <p role="alert" className="mt-6 px-4 py-3 rounded-xl text-[15.5px] font-medium bg-[#fdecea] text-[#8a1c12]">{error}</p>}
            {busy && <p role="status" className="mt-6 text-[15.5px] text-apple-subtext">Keep this page open until it&apos;s done.</p>}
            <div className="hidden lg:block mt-7">{button}</div>
          </div>
        </div>
        <Arrives html={html} />
      </main>
      <footer className="safe-x lg:hidden flex-none border-t border-apple-border"><div className="px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))]">{button}</div></footer>
    </>
  );
}
