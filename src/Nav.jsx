import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

/**
 * Global navigation: a translucent bar with drop-down panels on wide screens
 * and a full-screen menu on phones.
 *
 * Each item is { id, label, onSelect | href, panel? }, where a panel is
 * { title, links: [{ label, detail?, onSelect | href }] }.
 */
export default function Nav({ items, activeId, onHome }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openPanel, setOpenPanel] = useState(null);
  const [panelHeight, setPanelHeight] = useState(0);
  const panelRef = useRef(null);
  const headerRef = useRef(null);
  const hoverTimer = useRef(null);

  const panel = items.find((item) => item.id === openPanel)?.panel;

  const closeAll = () => {
    clearTimeout(hoverTimer.current);
    setMenuOpen(false);
    setOpenPanel(null);
  };

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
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

  useLayoutEffect(() => {
    setPanelHeight(panel ? panelRef.current.scrollHeight : 0);
  }, [openPanel]);

  // Small delay so brushing past the bar doesn't open or swap panels.
  const hoverPanel = (event, id) => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setOpenPanel(id), id ? 90 : 160);
  };

  const linkProps = ({ href, onSelect }) =>
    href
      ? {
          href,
          onClick: closeAll,
          ...(href.startsWith("http") && { target: "_blank", rel: "noreferrer" }),
        }
      : {
          onClick: () => {
            closeAll();
            onSelect();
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
        className={`safe-x fixed inset-x-0 top-0 z-50 text-[#1d1d1f] transition-colors duration-300 ${
          menuOpen || panel ? "bg-[#fafafc]" : "nav-glass"
        }`}
      >
        <nav
          aria-label="Main"
          className="max-w-[1024px] mx-auto h-11 px-4 flex items-center justify-between text-xs tracking-[-0.01em]"
        >
          <button
            onClick={() => {
              closeAll();
              onHome();
            }}
            onPointerEnter={(event) => hoverPanel(event, null)}
            className="h-11 -ml-2 px-2 text-[15px] font-semibold tracking-[-0.02em]"
          >
            Zak Farnworth
          </button>

          <ul className="hidden md:flex items-center gap-2 lg:gap-5">
            {items.map((item) => {
              const Tag = item.href ? "a" : "button";
              const isOpen = openPanel === item.id;
              return (
                <li
                  key={item.id}
                  className="relative flex items-center"
                  onPointerEnter={(event) =>
                    hoverPanel(event, item.panel ? item.id : null)
                  }
                >
                  <Tag
                    {...linkProps(item)}
                    aria-current={activeId === item.id ? "page" : undefined}
                    className={`h-11 px-3 flex items-center transition-colors hover:text-black ${
                      activeId === item.id || isOpen ? "text-black" : "text-black/70"
                    }`}
                  >
                    {item.label}
                  </Tag>
                  {item.panel && (
                    // Keyboard route to the panel; appears only when focused.
                    <button
                      aria-label={`${item.label} menu`}
                      aria-expanded={isOpen}
                      aria-controls="nav-panel"
                      onClick={() => setOpenPanel(isOpen ? null : item.id)}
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

        {/* DROP-DOWN PANEL */}
        <div
          id="nav-panel"
          className="hidden md:block absolute inset-x-0 top-11 overflow-hidden bg-[#fafafc] nav-panel-height"
          style={{ height: panelHeight }}
        >
          <div ref={panelRef}>
            {panel && (
              <div
                key={openPanel}
                className="max-w-[1024px] mx-auto px-4 pt-10 pb-16 short:pt-5 short:pb-8"
              >
                <p className="nav-item-in text-xs text-[#6e6e73]">{panel.title}</p>
                <ul className="mt-3">
                  {panel.links.map((link, i) => {
                    const Tag = link.href ? "a" : "button";
                    return (
                      <li
                        key={link.label}
                        className="nav-item-in"
                        style={{ animationDelay: `${(i + 1) * 35}ms` }}
                      >
                        <Tag
                          {...linkProps(link)}
                          className="inline-flex flex-wrap items-baseline gap-x-3 py-1.5 text-left text-2xl font-semibold tracking-[-0.02em] hover:text-apple-blue transition-colors"
                        >
                          {link.label}
                          {link.detail && (
                            <span className="text-[17px] font-normal tracking-normal text-[#6e6e73]">
                              {link.detail}
                            </span>
                          )}
                        </Tag>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Blurs the page behind an open panel */}
      <div
        aria-hidden="true"
        onClick={closeAll}
        className={`hidden md:block fixed inset-0 z-40 bg-[#e8e8ed]/40 backdrop-blur-xl transition-[opacity,visibility] duration-300 ${
          panel ? "opacity-100 visible" : "opacity-0 invisible"
        }`}
      />

      {/* MOBILE MENU */}
      <div
        id="mobile-menu"
        className={`md:hidden safe-x fixed inset-0 z-40 pt-11 bg-[#fafafc] overflow-y-auto overscroll-contain transition-[opacity,visibility] duration-300 ${
          menuOpen ? "opacity-100 visible" : "opacity-0 invisible"
        }`}
      >
        <ul className="px-8 sm:px-12 pt-6 pb-12 short:pt-2 short:pb-6">
          {items.map((item, i) => {
            const Tag = item.href ? "a" : "button";
            return (
              <li
                key={item.id}
                className={menuOpen ? "nav-item-in" : ""}
                style={{ animationDelay: `${80 + i * 45}ms` }}
              >
                <Tag
                  {...linkProps(item)}
                  aria-current={activeId === item.id ? "page" : undefined}
                  className="group w-full min-h-[52px] short:min-h-[44px] flex items-center justify-between text-left text-[28px] short:text-2xl font-semibold tracking-[-0.02em]"
                >
                  {item.label}
                  <ChevronRight className="w-5 h-5 text-[#86868b]" />
                </Tag>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
