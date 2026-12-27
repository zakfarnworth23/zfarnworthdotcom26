import React, { useEffect } from "react";
import CookieNotice from "./CookieNotice.jsx";
import Footer from "./Footer.jsx";
import Nav from "./Nav.jsx";
import { navItems } from "../data/navigation.js";

/** The navigation bar and footer shared by every page. */
export default function Layout({ page, darkNav = false, children }) {
  // The page is drawn after the browser looks for the #section in the address,
  // so links such as /#contact from another page need a nudge.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
  }, []);

  return (
    <div className="min-h-screen bg-apple-page text-apple-text font-sans">
      <div className={`contents text-apple-text ${darkNav ? "theme-dark" : ""}`}>
        <Nav items={navItems} activeId={page} />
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
