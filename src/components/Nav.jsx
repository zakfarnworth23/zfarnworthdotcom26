import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { holdScroll, scrollToTop } from "../smooth.js";

/**
 * Global navigation: a translucent bar with drop-down panels on wide screens
 * and a full-screen menu on phones.
 *
 * Each item is { id, label, href, panel? }, where a panel is
 * { title, links: [{ label, detail?, href }] }. `clear` hides the bar's own
 * background, for sitting on a picture, and gives it more room on wide
 * screens (.nav-roomy in src/index.css).
 */
export default function Nav({ items, activeId, clear = false }) {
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
      if (href === window.location.pathname && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        window.history.replaceState(null, "", href);
        scrollToTop();
      }
    },
    ...(href.startsWith("http") && { target: "_blank", rel: "noreferrer" }),
  });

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
        className={`site-nav fixed inset-x-0 top-0 z-50 text-apple-text transition-colors duration-300 ${clear ? "nav-roomy" : ""}`}
      >
        {/* The blur layer never changes; a solid layer fades in over it. */}
        {/* Taken away entirely on a picture, not just made invisible: Safari on
            iPhone colours the strip around the clock from it even when hidden. */}
        {glass && <div aria-hidden="true" className={`nav-glass nav-tall absolute inset-x-0 top-0 ${clear ? "is-leaving" : ""}`} />}
        <div
          aria-hidden="true"
          className={`nav-solid nav-tall absolute inset-x-0 top-0 ${
            menuOpen || panelOpen ? "opacity-100" : "opacity-0"
          } ${clear && !menuOpen && !panelOpen ? "" : "bg-apple-nav"}`}
        />

        <div className="safe-x relative z-10">
        <nav
          aria-label="Main"
          className="nav-row nav-tall mx-auto flex items-center justify-between tracking-[-0.01em]"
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
          </ul>

          <button
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="md:hidden w-11 h-11 -mr-3 relative grid place-items-center"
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

      {/* MOBILE MENU */}
      <div
        id="mobile-menu"
        className={`md:hidden safe-x fixed inset-0 z-40 pt-11 bg-apple-nav overflow-y-auto overscroll-contain transition-[opacity,visibility] duration-300 ${
          menuOpen ? "opacity-100 visible" : "opacity-0 invisible"
        }`}
      >
        <ul className="px-8 sm:px-12 pt-6 pb-12 short:pt-2 short:pb-6">
          {items.map((item, i) => {
            return (
              <li
                key={item.id}
                className={menuOpen ? "nav-item-in" : ""}
                style={{ animationDelay: `${80 + i * 45}ms` }}
              >
                <a
                  {...linkProps(item)}
                  aria-current={activeId === item.id ? "page" : undefined}
                  className="group w-full min-h-[52px] short:min-h-[44px] flex items-center justify-between text-left text-[28px] short:text-2xl font-semibold tracking-[-0.02em]"
                >
                  {item.label}
                  <ChevronRight className="w-5 h-5 text-apple-text/70" />
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
