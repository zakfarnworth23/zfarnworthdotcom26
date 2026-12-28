import React, { useEffect, useLayoutEffect, useState } from "react";
import CookieNotice from "./CookieNotice.jsx";
import Footer from "./Footer.jsx";
import Nav from "./Nav.jsx";
import { navItems } from "../data/navigation.js";
import { startSmoothScroll } from "../smooth.js";

// Where the page is scrolled to when it opens with a full-screen picture: at the
// "top", still "over" the picture, or "past" it.
function usePicturePosition(active) {
  const [position, setPosition] = useState(active ? "top" : "past");
  useEffect(() => {
    if (!active) return setPosition("past");
    const update = () =>
      setPosition(window.scrollY < 8 ? "top" : window.scrollY < window.innerHeight - 66 ? "over" : "past");
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [active]);
  return position;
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
 * bar starts see-through, on top of a full-screen picture.
 */
export default function Layout({ page, darkNav = false, overPicture = false, children }) {
  const position = usePicturePosition(overPicture);
  useEdges(position !== "past", darkNav);
  // The page is drawn after the browser looks for the #section in the address,
  // so links such as /#contact from another page need a nudge.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
    startSmoothScroll();
  }, []);

  return (
    <div className="min-h-screen bg-apple-page text-apple-text font-sans">
      <div className={`contents text-apple-text ${darkNav || position !== "past" ? "theme-dark" : ""}`}>
        <Nav items={navItems} activeId={page} clear={position === "top"} />
      </div>

      {/* Keeps the footer at the bottom of the window on short pages. */}
      <div className="pt-11 min-h-screen flex flex-col">
        <div className="flex-1">{children}</div>
        <Footer />
      </div>
      <CookieNotice />
    </div>
  );
}
