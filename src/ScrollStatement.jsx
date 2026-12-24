import React, { useLayoutEffect, useRef } from "react";

const DIM = 0.16;
// How many words are part-way through lighting up at any moment.
const SPREAD = 5;

/**
 * Large text whose words light up in reading order as it scrolls into view.
 * With reduced motion turned on, the text is simply shown.
 *
 * `lines` is an array of { as, className, parts }, each part being
 * { text, strong? }.
 */
export default function ScrollStatement({ lines, className }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const root = ref.current;
    const words = [...root.querySelectorAll("[data-word]")];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const paint = () => {
      frame = 0;
      const { top, height } = root.getBoundingClientRect();
      const vh = window.innerHeight;
      // Starts as the text enters near the bottom of the screen and finishes
      // once its last line has risen to 65% of the way down.
      const progress = (vh * 0.88 - top) / (height + vh * 0.23);
      const lit = reduced.matches
        ? Infinity
        : progress * (words.length + SPREAD);
      words.forEach((word, i) => {
        const amount = Math.min(1, Math.max(0, (lit - i) / SPREAD));
        // Repaint only the few words that are changing.
        const opacity = (DIM + (1 - DIM) * amount).toFixed(2);
        if (word.style.opacity !== String(Number(opacity))) word.style.opacity = opacity;
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    paint();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduced.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {lines.map(({ as: Tag, className: lineClass, parts }, l) => (
        <Tag key={l} className={lineClass}>
          {parts.map(({ text, strong }, p) =>
            text.split(" ").map((word, w) => (
              <React.Fragment key={`${p}-${w}`}>
                <span data-word className={strong ? "text-apple-text" : undefined}>
                  {word}
                </span>{" "}
              </React.Fragment>
            ))
          )}
        </Tag>
      ))}
    </div>
  );
}
