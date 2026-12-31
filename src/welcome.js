import { readTime } from "./storyblok.js";

const KEY = "welcome-seen";

/** Whether the welcome screen is on, and it is between its start and end times. */
export function welcomeStatus(welcome, now = Date.now()) {
  if (!welcome?.enabled || !welcome.heading?.trim()) return "off";
  if (readTime(welcome.starts) > now) return "waiting";
  const ends = readTime(welcome.ends);
  return ends && ends <= now ? "ended" : "on";
}

// Changing the words or times makes it new again to people who have seen it.
const signOf = ({ label, heading, text, starts }) => [label, heading, text, starts].map((part) => part || "").join("|");
const storeFor = ({ repeat }) => (repeat === "once" ? localStorage : repeat === "always" ? null : sessionStorage);

/** Whether to show it to this visitor now. */
export function welcomeWanted(welcome) {
  // A link to a part of the page goes straight there.
  if (welcomeStatus(welcome) !== "on" || window.location.hash) return false;
  try {
    return storeFor(welcome)?.getItem(KEY) !== signOf(welcome);
  } catch {
    return true;
  }
}

export function welcomeSeen(welcome) {
  try {
    storeFor(welcome)?.setItem(KEY, signOf(welcome));
  } catch {
    // Storage is switched off: it shows again next time.
  }
}
