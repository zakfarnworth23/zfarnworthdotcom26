import React, { useEffect, useLayoutEffect, useState } from "react";
import CookieNotice from "./CookieNotice.jsx";
import Footer from "./Footer.jsx";
import Nav from "./Nav.jsx";
import PreviewBadge from "./PreviewBadge.jsx";
import { navItems } from "../data/navigation.js";
import { startSmoothScroll } from "../smooth.js";

// Whether a page that opens with a full-screen picture is still at its very top.
// The two distances differ so that a small wobble can't flip it back and forth.
function useAtTop(active) {
  const [atTop, setAtTop] = useState(active);
  useEffect(() => {
    if (!active) return setAtTop(false);
    const update = () => setAtTop((was) => window.scrollY < (was ? 24 : 6));
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [active]);
  return atTop;
}

// Phones colour the strip around the clock to suit the page: some from the
// theme-color tags, newer iPhones and iPads from the body's background. Black
// carries on from a dark picture, and the menu's own dark colour from a dark menu.
function useEdges(black, dark) {
  useLayoutEffect(() => {
    const tags = [...document.querySelectorAll('meta[name="theme-color"]')];
    for (const tag of tags) {
      tag.dataset.usual ||= tag.content;
      tag.content = black ? "#000000" : tag.dataset.usual;
    }
    document.body.classList.toggle("black-edges", black);
    document.body.classList.toggle("dark-edges", dark && !black);
  }, [black, dark]);
}

/**
 * The navigation bar and footer shared by every page. With `overPicture` the
 * bar is see-through at the very top, on a full-screen picture, and fades to
 * its usual look as soon as the page is scrolled.
 */
export default function Layout({ page, darkNav = false, overPicture = false, children }) {
  const atTop = useAtTop(overPicture);
  useEdges(atTop, darkNav);
  // The page is drawn after the browser looks for the #section in the address,
  // so links such as /#contact from another page need a nudge.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
    startSmoothScroll();
  }, []);

  return (
    <div className="min-h-screen bg-apple-page text-apple-text font-sans">
      <div className={`contents text-apple-text ${darkNav || atTop ? "theme-dark" : ""}`}>
        <Nav items={navItems} activeId={page} clear={atTop} />
      </div>

      {/* Keeps the footer at the bottom of the window on short pages. */}
      <div className="pt-11 min-h-screen flex flex-col">
        <div className="flex-1">{children}</div>
        <Footer />
      </div>
      <CookieNotice />
      <PreviewBadge />
    </div>
  );
}
