// The letters that were sent from here, newest first. They are kept on this device
// alone: the real copies are in Sent Items, which the site has no way to read.
const KEPT = "letters sent";
const MOST = 100;

export function sentLetters() {
  try {
    const kept = JSON.parse(localStorage.getItem(KEPT));
    return Array.isArray(kept) ? kept.filter((one) => one && typeof one.text === "string" && typeof one.name === "string") : [];
  } catch {
    return [];
  }
}

const keep = (letters) => {
  try {
    localStorage.setItem(KEPT, JSON.stringify(letters.slice(0, MOST)));
  } catch {
    // Storage is off, or full.
  }
  return sentLetters();
};

/** `signed` says whether it had a signature; the signature itself isn't kept. */
export const keepSent = ({ name, email, text, signed }) => keep([{ id: `${Date.now()}`, date: Date.now(), name, email, text, signed }, ...sentLetters()]);
export const forgetSent = (id) => keep(sentLetters().filter((one) => one.id !== id));
