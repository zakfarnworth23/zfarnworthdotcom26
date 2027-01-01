// Colours that can be chosen for blocks in Storyblok, and for the newsletter.
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** From 1, the same, to 21, black and white. */
export const contrast = (a, b) => {
  const [dim, bright] = [light(a), light(b)].sort((x, y) => x - y);
  return (bright + 0.05) / (dim + 0.05);
};

/** The names match the lists in storyblok/components.js. */
export const COLOURS = {
  navy: "#0a3d8f", blue: "#0066cc", sky: "#8cc8f2", teal: "#1c5a70", green: "#1f4d3a", burgundy: "#4d1220", red: "#b3261e",
  purple: "#4b2a7b", orange: "#c2500a", gold: "#f0b65a", black: "#1d1d1f", grey: "#ececf0", white: "#ffffff",
};

/** A colour code that was typed in, such as "0a3d8f" or "#FFF", or null. */
export function readColour(typed) {
  const [, code] = String(typed || "").trim().match(/^#?([\da-f]{3}|[\da-f]{6})$/i) || [];
  return code ? `#${(code.length === 3 ? code.replace(/./g, "$&$&") : code).toLowerCase()}` : null;
}

/** The one chosen in Storyblok: a name, or "own" with the code in its own box. */
export const chosen = (name, own) => (name === "own" ? readColour(own) : COLOURS[name]) || null;

/** Black or white, whichever is easier to read on it. */
export const inkOn = (colour) => ["#ffffff", "#1d1d1f", "#000000"].find((ink) => contrast(colour, ink) >= 4.5);

/** The button's colour: the one chosen if it can be seen there, or one that goes with the panel. */
export function buttonOn(panel, wanted) {
  const usual = { "#4d1220": "#f0b65a", "#1d1d1f": "#8cc8f2" }[panel] || (inkOn(panel) === "#ffffff" ? "#ffffff" : "#0a3d8f");
  return [wanted, usual, inkOn(panel)].find((colour) => colour && contrast(colour, panel) >= 1.4);
}
