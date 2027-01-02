// The letters that were sent from here, newest first. They are kept on this device
// alone: the real copies are in Sent Items, which the site has no way to read.
import { blocksOf } from "./blocks.js";

const KEPT = "letters sent";
const MOST = 100;

export function sentLetters() {
  try {
    const kept = JSON.parse(localStorage.getItem(KEPT));
    // The first ones were only words.
    return (Array.isArray(kept) ? kept : [])
      .map((one) => (typeof one?.text === "string" && !one.blocks ? { ...one, blocks: blocksOf(one.text) } : one))
      .filter((one) => typeof one?.name === "string" && Array.isArray(one.blocks));
  } catch {
    return [];
  }
}

const keep = (letters) => {
  const light = (one) => ({ ...one, blocks: one.blocks.filter(({ type }) => type !== "picture") });
  // Pictures take up most of the room, so older letters lose theirs first.
  for (const shrink of [(one) => one, (one, at) => (at ? light(one) : one), light]) {
    try {
      localStorage.setItem(KEPT, JSON.stringify(letters.slice(0, MOST).map(shrink)));
      break;
    } catch {
      // Storage is full, or off.
    }
  }
  return sentLetters();
};

/** `signed` says whether it had a signature; the signature itself isn't kept. */
export const keepSent = ({ name, email, head, blocks, signed }) => keep([{ id: `${Date.now()}`, date: Date.now(), name, email, head, blocks, signed }, ...sentLetters()]);
export const forgetSent = (id) => keep(sentLetters().filter((one) => one.id !== id));
