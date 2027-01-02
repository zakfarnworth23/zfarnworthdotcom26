import React, { useEffect, useRef, useState } from "react";

const LAPTOP = 1280;
const TABLET = 700; // narrower is Storyblok's phone view, shown as it is
const EDITORS = ["https://app.storyblok.com", "https://app-beta.storyblok.com"];
const NAME = "fitted-preview";

/** Whether this is the page inside the frame below. */
export const isFitted = () => window.name === NAME && window.parent !== window;

const size = () => {
  const { innerWidth: width, innerHeight: height } = window;
  const scale = width >= TABLET && width < LAPTOP ? width / LAPTOP : 1;
  return { scale, width: width / scale, height: height / scale };
};

/**
 * The editor's space is narrower than a laptop, which would show the tablet's
 * layout. This shows the page as wide as on a laptop, made smaller to fit, and
 * passes messages between it and Storyblok.
 */
export default function Fitted() {
  const frame = useRef(null);
  // Browsers won't show a page inside itself at the very same address.
  const inside = `${window.location.pathname}${window.location.search}${window.location.search ? "&" : "?"}fitted=1`;
  const [{ scale, width, height }, setSize] = useState(size);

  useEffect(() => {
    const resize = () => setSize(size());
    const pass = ({ source, origin, data }) => {
      const page = frame.current?.contentWindow;
      if (source === page && origin === window.location.origin) {
        EDITORS.filter((editor) => !window.location.ancestorOrigins || window.location.ancestorOrigins[0] === editor).forEach((editor) => window.parent.postMessage(data, editor));
      } else if (source === window.parent && EDITORS.includes(origin)) {
        page?.postMessage(data, window.location.origin);
      }
    };
    window.addEventListener("resize", resize);
    window.addEventListener("message", pass);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("message", pass);
    };
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden bg-apple-bg">
      <iframe ref={frame} name={NAME} title="Preview" src={inside} allow="fullscreen" style={{ width, height, transform: `scale(${scale})`, transformOrigin: "0 0" }} className="block border-0 max-w-none" />
    </div>
  );
}
