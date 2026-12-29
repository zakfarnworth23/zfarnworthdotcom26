import React, { useEffect, useState } from "react";
import { imageProps } from "../storyblok.js";

const DAY = 86400;

/** Whether a time has come, changing by itself the moment it does. */
export function useArrived(time) {
  const at = time ? time.getTime() : 0;
  const [now, setNow] = useState(Date.now);
  const arrived = at <= now;
  useEffect(() => {
    if (arrived) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [at, arrived]);
  return arrived;
}

export const ukTime = (time) =>
  time.toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/London" });

// Days, hours, minutes and seconds left, leaving out any at the front that are
// zero, but always at least minutes and seconds.
function parts(seconds) {
  const all = [
    ["day", Math.floor(seconds / DAY)],
    ["hour", Math.floor((seconds % DAY) / 3600)],
    ["minute", Math.floor((seconds % 3600) / 60)],
    ["second", seconds % 60],
  ];
  const first = all.findIndex(([, count]) => count > 0);
  return all.slice(first < 0 ? 2 : Math.min(first, 2));
}

/**
 * A dark panel counting down to a time. `label` says what happens then, such as
 * "Opens". The parent swaps it for the real thing; see useArrived.
 */
export default function Countdown({ time, label, image, className = "", onPeek }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((time - Date.now()) / 1000));
  const picture = imageProps(image);

  return (
    <div className={`countdown relative isolate overflow-hidden flex flex-col items-center justify-center px-4 py-6 text-center text-white ${className}`}>
      {picture && (
        <>
          <img {...picture} alt="" className="absolute inset-0 -z-10 w-full h-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-black/60" />
        </>
      )}
      <div aria-hidden="true" className="flex justify-center gap-x-5 sm:gap-x-10">
        {parts(seconds).map(([unit, count]) => (
          <div key={unit} className="min-w-[2ch] text-[34px] sm:text-[64px]">
            <div className="leading-none font-light tracking-[-0.04em] tabular-nums">{String(count).padStart(2, "0")}</div>
            <div className="mt-1.5 sm:mt-2.5 text-[12px] sm:text-[15px] leading-tight text-white/80">{unit}{count === 1 ? "" : "s"}</div>
          </div>
        ))}
      </div>
      <p className="mt-4 sm:mt-8 text-[15px] sm:text-[19px] font-medium text-balance">
        {label} <time dateTime={time.toISOString()}>{ukTime(time)}</time>
      </p>
      {/* Only on the preview site and in Storyblok, to check what is behind. */}
      {onPeek && (
        <button onClick={onPeek} className="mt-1 sm:mt-3 min-h-[36px] text-[13px] sm:text-[15px] underline underline-offset-4 text-white/80 hover:text-white">
          Only you see this: show it now
        </button>
      )}
    </div>
  );
}
