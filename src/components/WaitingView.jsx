import React, { useEffect, useState } from "react";
import { editable, imageProps } from "../storyblok.js";
import { opensAt } from "../waiting.js";

const DAY = 86400;

// Days, hours, minutes and seconds left, with no leading zero units.
function parts(seconds) {
  const all = [
    ["day", Math.floor(seconds / DAY)],
    ["hour", Math.floor((seconds % DAY) / 3600)],
    ["minute", Math.floor((seconds % 3600) / 60)],
    ["second", seconds % 60],
  ];
  const first = all.findIndex(([, count]) => count > 0);
  return all.slice(Math.min(first < 0 ? 3 : first, 2));
}

function Countdown({ opens, onDone }) {
  const left = () => Math.max(0, Math.ceil((opens - Date.now()) / 1000));
  const [seconds, setSeconds] = useState(left);
  useEffect(() => {
    const timer = setInterval(() => setSeconds(left()), 250);
    return () => clearInterval(timer);
  }, [+opens]);
  useEffect(() => {
    if (!seconds) onDone?.();
  }, [seconds]);

  return (
    <>
      <div aria-hidden="true" className="mt-10 sm:mt-14 flex flex-wrap gap-x-7 sm:gap-x-14 gap-y-6">
        {parts(seconds).map(([unit, count]) => (
          <div key={unit}>
            <div className="text-[52px] sm:text-[96px] leading-none font-light tracking-[-0.04em] tabular-nums">{String(count).padStart(2, "0")}</div>
            <div className="mt-2 sm:mt-3 text-[13px] sm:text-[15px] text-white/75">{unit}{count === 1 ? "" : "s"}</div>
          </div>
        ))}
      </div>
      <p className="mt-9 sm:mt-12 text-[17px] text-white/85">
        Opens{" "}
        <time dateTime={opens.toISOString()}>
          {opens.toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/London" })}
        </time>
      </p>
    </>
  );
}

/** Stands in for a page until it opens, with a countdown if there is a time. */
export default function WaitingView({ waiting, full = false, onDone, children }) {
  const opens = opensAt(waiting);
  const image = imageProps(waiting.image);
  return (
    <main
      {...editable(waiting)}
      className={`waiting relative isolate overflow-hidden text-white flex items-center ${full ? "min-h-[100svh]" : "min-h-[calc(100svh-44px)]"}`}
    >
      {image && (
        <>
          <img {...image} alt="" className="absolute inset-0 -z-10 w-full h-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-black/60" />
        </>
      )}
      <div className="safe-x w-full">
        <div className="max-w-[1680px] mx-auto px-6 sm:px-10 lg:px-16 py-20 sm:py-24 short:py-12">
          <h1 className="max-w-[16ch] text-[44px] sm:text-[clamp(3.5rem,6.4vw,6.5rem)] leading-[1.04] font-semibold tracking-[-0.045em] text-balance">
            {waiting.heading || "Something new is on its way."}
          </h1>
          {waiting.message && (
            <p className="mt-6 sm:mt-8 max-w-[640px] text-[19px] sm:text-2xl leading-[1.45] text-white/85 whitespace-pre-line text-pretty">{waiting.message}</p>
          )}
          {opens && opens > Date.now() && <Countdown opens={opens} onDone={onDone} />}
          {children}
        </div>
      </div>
    </main>
  );
}
