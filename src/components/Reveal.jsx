import React, { useEffect, useRef, useState } from "react";

/**
 * Plays a one-time entrance when the element scrolls into view: everything
 * inside marked `reveal-item` rises and fades in. The motion itself is in
 * src/index.css, and is switched off when Reduce Motion is on.
 */
export default function Reveal({ as: Tag = "div", className = "", children }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      // Wait until it is clear of the bottom edge of the screen.
      { rootMargin: "0px 0px -12% 0px" }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag ref={ref} className={`${className} ${shown ? "is-revealed" : ""}`}>
      {children}
    </Tag>
  );
}

/** Splits a heading into words that enter one after another. */
export function RevealWords({ text }) {
  return text.split(" ").map((word, i) => (
    <React.Fragment key={i}>
      <span
        className="reveal-item inline-block"
        style={{ transitionDelay: `${i * 90}ms` }}
      >
        {word}
      </span>{" "}
    </React.Fragment>
  ));
}
