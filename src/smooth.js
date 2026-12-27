// Eases mouse and trackpad scrolling to a stop, using Lenis. Touch screens do
// this by themselves and never download it. It stays off for people who ask for
// less motion, and inside the Storyblok editor.
let lenis = null;
let started = false;

export async function startSmoothScroll() {
  const suits = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  if (started || !suits.matches || window.self !== window.top) return;
  started = true;
  try {
    const { default: Lenis } = await import("lenis");
    lenis = new Lenis({ autoRaf: true, anchors: true, allowNestedScroll: true, lerp: 0.12 });
  } catch {
    // Ordinary scrolling carries on.
  }
}

/** Holds the page still while a full-screen menu is open. */
export function holdScroll(hold) {
  if (hold) lenis?.stop();
  else lenis?.start();
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0);
  else window.scrollTo({ top: 0 });
}
