import React, { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ChevronDown, Search } from "lucide-react";
import SearchOverlay from "./SearchOverlay.jsx";
import { holdScroll, scrollToTop } from "../smooth.js";

/**
 * Global navigation: a translucent bar with drop-down panels on wide screens
 * and a full-screen menu on phones.
 *
 * Each item is { id, label, href, panel? }, where a panel is
 * { title, links: [{ label, detail?, href }] }. `contacts` go at the foot of the
 * phone menu, and `onCover` hears when it covers the page. `clear` hides the bar's own
 * background, for sitting on a picture, and gives it more room on wide
 * screens (.nav-roomy in src/index.css).
 */
export default function Nav({ items, contacts = [], activeId, clear = false, onCover }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openPanel, setOpenPanel] = useState(null);
  // Stays on the last panel while it slides shut, so it doesn't empty mid-way.
  const [shownPanel, setShownPanel] = useState(null);
  const headerRef = useRef(null);
  const hoverTimer = useRef(null);

  const panel = items.find((item) => item.id === shownPanel)?.panel;
  const panelOpen = openPanel !== null;

  // Outlasts `clear` by a moment, so that the background can fade away first.
  const [glass, setGlass] = useState(!clear);
  useEffect(() => {
    if (!clear) return setGlass(true);
    const timer = setTimeout(() => setGlass(false), 300);
    return () => clearTimeout(timer);
  }, [clear]);

  // The bar takes on the phone menu's colours as the menu reaches it.
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    if (menuOpen === covered) return;
    const timer = setTimeout(() => setCovered(menuOpen), menuOpen ? 430 : 140);
    return () => clearTimeout(timer);
  }, [menuOpen, covered]);
  // Where the search icon that was pressed is, while the search is open.
  const [searchFrom, setSearchFrom] = useState(null);
  const over = covered || Boolean(searchFrom);
  useEffect(() => onCover?.(over), [over]);

  const showPanel = (id) => {
    if (id) setShownPanel(id);
    setOpenPanel(id);
  };

  const closeAll = () => {
    clearTimeout(hoverTimer.current);
    setMenuOpen(false);
    setOpenPanel(null);
  };

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    holdScroll(menuOpen);
    return () => {
      document.body.style.overflow = "";
      holdScroll(false);
    };
  }, [menuOpen]);

  // Unfolding or rotating a phone can cross the breakpoint with a menu open;
  // close it so the page doesn't stay scroll-locked.
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    desktop.addEventListener("change", closeAll);
    return () => desktop.removeEventListener("change", closeAll);
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => event.key === "Escape" && closeAll();
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Small delay so brushing past the bar doesn't open or swap panels.
  const hoverPanel = (event, id) => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => showPanel(id), id ? 50 : 140);
  };

  const linkProps = ({ href }) => ({
    href,
    onClick: (event) => {
      closeAll();
      // Already on this page: glide to the top rather than reloading it.
      if (href === window.location.pathname && !window.location.search && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        window.history.replaceState(null, "", href);
        scrollToTop();
      }
    },
    ...(href.startsWith("http") && { target: "_blank", rel: "noreferrer" }),
  });

  // Still a link to the Search page, for opening it in a new tab.
  const searchProps = {
    href: "/search",
    "aria-label": "Search",
    onClick: (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || activeId === "search") return;
      event.preventDefault();
      const icon = event.currentTarget.getBoundingClientRect();
      flushSync(() => {
        closeAll();
        setSearchFrom({ x: icon.x + icon.width / 2, y: icon.y + icon.height / 2 });
      });
    },
  };

  return (
    <>
      <header
        ref={headerRef}
        onPointerLeave={(event) => hoverPanel(event, null)}
        onBlur={(event) => {
          if (event.relatedTarget && !headerRef.current.contains(event.relatedTarget)) {
            setOpenPanel(null);
          }
        }}
        className={`site-nav fixed inset-x-0 top-0 z-50 text-apple-text transition-colors ${covered ? "theme-device duration-150" : "duration-300"} ${clear ? "nav-roomy" : ""}`}
      >
        {/* The blur layer never changes; a solid layer fades in over it. */}
        {/* Taken away entirely on a picture, not just made invisible: Safari on
            iPhone colours the strip around the clock from it even when hidden. */}
        {glass && <div aria-hidden="true" className={`nav-glass absolute inset-x-0 top-0 ${clear || covered ? "is-leaving" : ""}`} />}
        <div
          aria-hidden="true"
          className={`nav-solid absolute inset-x-0 top-0 ${
            panelOpen ? "opacity-100" : "opacity-0"
          } ${clear && !panelOpen ? "" : "bg-apple-nav"}`}
        />

        <div className="nav-measure safe-x relative z-10">
        <nav
          aria-label="Main"
          className="nav-row nav-main mx-auto flex items-center justify-between tracking-[-0.01em]"
        >
          <a
            {...linkProps({ href: "/" })}
            onPointerEnter={(event) => hoverPanel(event, null)}
            className="nav-name h-11 flex items-center -ml-2 px-2 font-semibold tracking-[-0.02em]"
          >
            Zak Farnworth
          </a>

          <ul className="nav-links hidden md:flex items-center gap-2 lg:gap-5">
            {items.map((item) => {
              const isOpen = openPanel === item.id;
              return (
                <li
                  key={item.id}
                  className="relative flex items-center"
                  onPointerEnter={(event) =>
                    hoverPanel(event, item.panel ? item.id : null)
                  }
                >
                  <a
                    {...linkProps(item)}
                    aria-current={activeId === item.id ? "page" : undefined}
                    className={`h-11 px-3 flex items-center transition-colors hover:text-apple-text ${
                      activeId === item.id || isOpen ? "text-apple-text" : "text-apple-text/70"
                    }`}
                  >
                    {item.label}
                  </a>
                  {item.panel && (
                    // Keyboard route to the panel; appears only when focused.
                    <button
                      aria-label={`${item.label} menu`}
                      aria-expanded={isOpen}
                      aria-controls="nav-panel"
                      onClick={() => showPanel(isOpen ? null : item.id)}
                      className="absolute -right-2 w-5 h-5 grid place-items-center opacity-0 pointer-events-none focus-visible:opacity-100"
                    >
                      <ChevronDown className="w-3 h-3" />
                    </button>
                  )}
                </li>
              );
            })}
            <li className="flex items-center" onPointerEnter={(event) => hoverPanel(event, null)}>
              <a {...searchProps} className="h-11 px-3 flex items-center text-apple-text/70 hover:text-apple-text transition-colors">
                <Search className="w-[15px] h-[15px]" strokeWidth={1.8} />
              </a>
            </li>
          </ul>

          <div className="md:hidden flex items-center -mr-3">
          <a {...searchProps} className="w-11 h-11 grid place-items-center">
            <Search className="w-[18px] h-[18px]" strokeWidth={1.7} />
          </a>
          <button
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="w-11 h-11 relative grid place-items-center"
          >
            {["rotate-45", "-rotate-45"].map((open, i) => (
              <span
                key={open}
                className={`absolute w-[17px] h-[1.5px] rounded-full bg-current transition-transform duration-300 ${
                  menuOpen ? open : i ? "translate-y-[3.5px]" : "-translate-y-[3.5px]"
                }`}
              />
            ))}
          </button>
          </div>
        </nav>
        </div>

        {/* DROP-DOWN PANEL: slides out from behind the bar */}
        <div
          id="nav-panel"
          className={`nav-drop hidden md:block absolute inset-x-0 overflow-hidden transition-[visibility] duration-300 ${
            panelOpen ? "visible" : "invisible"
          }`}
        >
          <div
            className={`nav-panel safe-x bg-apple-nav ${
              panelOpen ? "translate-y-0" : "-translate-y-full"
            }`}
          >
            {panel && (
              <div
                key={shownPanel}
                className="nav-row mx-auto pt-10 pb-16 short:pt-5 short:pb-8"
              >
                <p className="nav-item-in text-xs text-apple-text/70">{panel.title}</p>
                <ul className="mt-3">
                  {panel.links.map((link, i) => {
                    return (
                      <li
                        key={link.label}
                        className="nav-item-in"
                        style={{ animationDelay: `${(i + 1) * 35}ms` }}
                      >
                        <a
                          {...linkProps(link)}
                          className="inline-flex flex-wrap items-baseline gap-x-3 py-1.5 text-left text-2xl font-semibold tracking-[-0.02em] hover:text-apple-blue transition-colors"
                        >
                          {link.label}
                          {link.detail && (
                            <span className="text-[17px] font-normal tracking-normal text-apple-text/70">
                              {link.detail}
                            </span>
                          )}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Dims the page behind an open panel */}
      <div
        aria-hidden="true"
        onClick={closeAll}
        className={`hidden md:block fixed inset-0 z-40 bg-black/40 dark:bg-black/70 transition-[opacity,visibility] duration-300 ${
          panelOpen ? "opacity-100 visible" : "opacity-0 invisible"
        }`}
      />

      {searchFrom && <SearchOverlay from={searchFrom} onClose={() => setSearchFrom(null)} />}

      {/* MOBILE MENU */}
      <div
        id="mobile-menu"
        className={`menu theme-device md:hidden safe-x fixed inset-0 z-40 bg-apple-bg text-apple-text overflow-y-auto overscroll-contain ${menuOpen ? "is-open" : ""}`}
      >
        <div className="min-h-full flex flex-col justify-between gap-6 px-4 pt-[min(132px,16svh)] short:pt-14 pb-[max(28px,calc(env(safe-area-inset-bottom)+16px))] short:pb-3">
          <ul>
            {items.map((item, i) => (
              <li key={item.id} className="menu-item" style={{ "--i": i }}>
                <a
                  {...linkProps(item)}
                  aria-current={activeId === item.id ? "page" : undefined}
                  className={`menu-link flex items-center min-h-[44px] short:min-h-[38px] leading-[1.24] font-semibold tracking-[-0.05em] active:opacity-60 transition-opacity ${
                    activeId === item.id ? "text-apple-blue" : ""
                  }`}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          {contacts.length > 0 && (
            <ul className="menu-item flex flex-wrap gap-x-7" style={{ "--i": items.length }}>
              {contacts.map((contact) => (
                <li key={contact.name}>
                  <a {...linkProps(contact)} className="flex items-center min-h-[44px] text-[17px] font-medium text-apple-subtext active:text-apple-text">
                    {contact.name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
