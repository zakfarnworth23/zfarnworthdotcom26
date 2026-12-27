import { useSyncExternalStore } from "react";

// Whether visitors allow content from other sites, such as LinkedIn posts and
// YouTube videos, which can set cookies. The site sets none of its own. The
// answer is kept in this browser and asked for again after six months.
const KEY = "cookie-choice";
const SIX_MONTHS = 1000 * 60 * 60 * 24 * 182;

// The Storyblok editor always shows everything and never asks.
const inEditor = document.getElementById("root")?.dataset.page === "preview";

function read() {
  if (inEditor) return "allowed";
  try {
    const { choice, at } = JSON.parse(localStorage.getItem(KEY)) || {};
    const current = at <= Date.now() && Date.now() - at < SIX_MONTHS;
    return current && ["allowed", "refused"].includes(choice) ? choice : null;
  } catch {
    return null;
  }
}

let state = { choice: read(), asking: false };
const listeners = new Set();
const update = (next) => {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
};

export function choose(choice) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ choice, at: Date.now() }));
  } catch {
    // Storage is switched off: the answer lasts until the page closes.
  }
  update({ choice, asking: false });
}

/** Brings the notice back so that an answer can be changed. */
export const askAgain = () => update({ asking: true });

// Another tab changed the answer.
window.addEventListener("storage", ({ key }) => {
  if (key === KEY || key === null) update({ choice: read() });
});

/** { choice: "allowed" | "refused" | null, asking } */
export const useConsent = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state
  );
