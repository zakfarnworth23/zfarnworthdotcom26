import { safeLink } from "../../build/issue.js";

/** Reads what has been typed on the page back into pieces: { text, bold, italic, href }. */
export function readWords(root) {
  const pieces = [];
  const add = (text, look) => {
    const last = pieces[pieces.length - 1];
    if (last && last.bold === look.bold && last.italic === look.italic && last.href === look.href) last.text += text;
    else pieces.push({ text, ...look });
  };
  const ended = () => !pieces.length || pieces[pieces.length - 1].text.endsWith("\n");
  const walk = (node, look) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.data.replace(/\u00a0/g, " ").replace(/[\r\n\t]+/g, " ");
      if (text) add(text, look);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.tagName === "BR") return add("\n", look);
    const own = { ...look };
    const weight = node.style.fontWeight;
    if (/^(B|STRONG)$/.test(node.tagName)) own.bold = true;
    if (weight) own.bold = weight === "bold" || Number(weight) >= 600 || undefined;
    if (/^(I|EM)$/.test(node.tagName)) own.italic = true;
    if (node.style.fontStyle) own.italic = node.style.fontStyle === "italic" || undefined;
    if (node.tagName === "A") own.href = safeLink(node.getAttribute("href")) || undefined;
    const block = /^(DIV|P|LI|H\d)$/.test(node.tagName);
    if (block && !ended()) add("\n", look);
    node.childNodes.forEach((child) => walk(child, own));
  };
  root.childNodes.forEach((node) => walk(node, {}));
  // Browsers keep a last line break that doesn't show.
  const last = pieces[pieces.length - 1];
  if (last) last.text = last.text.replace(/\n$/, "");
  return pieces.filter(({ text }) => text).map((piece) => JSON.parse(JSON.stringify(piece)));
}

export const plainWords = (words = []) => words.map(({ text }) => text).join("").replace(/\s+/g, " ").trim();
