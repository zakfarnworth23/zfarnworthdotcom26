// Where everything goes on a letter. The PDF (build/letter.js) and the live
// preview (LetterPreview.jsx) are both drawn from this, so that they match.
import { blocksOf, isEmpty } from "./blocks.js";
import { logo, personal } from "./logo.js";

export const PAGE = { width: 595.28, height: 841.89 }; // A4, in points
export const ADDRESS = "contact@farnworth.org.uk";
export const LOGO = logo;
// Addresses are written out in full, for letters that are printed.
const SITE = "www.farnworth.org.uk";

/** What a letter can have at the top, and at the foot of each page. */
export const HEADS = {
  office: { name: "Office", logo, about: "Learn more about the Office of Zak Farnworth at ", address: `${SITE}/office-of-zak-farnworth` },
  personal: { name: "Personal", logo: personal, about: "", address: SITE },
};

const INK = "#1d1d1f";
const GREY = "#6e6e73";
const BLUE = logo.bar.colour;
// The same blue, dark enough for small words.
const DEEP = "#1f6a9c";
const SIDE = 62;
const RIGHT = PAGE.width - SIDE;
const LAST = PAGE.height - 92;
const SIZE = 11;
const LINE = 17.5;

/** What the letter's font can print: European alphabets, and common signs. */
const PRINTS =
  /[\s\u0020-\u007e\u00a0-\u024f\u0259\u02bc\u0300-\u0304\u0370-\u03ff\u0400-\u045f\u0490\u0491\u1e00-\u1eff\u2010-\u2015\u2018-\u201e\u2020-\u2022\u2026\u2030\u2032\u2033\u2039\u203a\u2044\u20ac\u2116\u2122\u2190-\u2193\u2212\u2248\u2260\u2264\u2265]/;
export const cantPrint = (text) => [...new Set([...text].filter((c) => !PRINTS.test(c)))];

/** Tidies what was typed, so that nothing invisible reaches the page. */
export const tidy = (text) =>
  text.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").replace(/[\u0000-\u0009\u000b-\u001f\u200b-\u200d\ufe0f]/g, "").trim();

/**
 * The pages of a letter, each a list of things to draw. Places are measured from
 * the top left, and `y` is the line that words stand on. `measure(words, size,
 * bold)` gives their width. `signature` is its { width, height }, or null. What is
 * in it is either `blocks` (blocks.js) or plain `text`.
 */
export function layOut({ name, email, text = "", blocks = blocksOf(tidy(text)), head = "office", signature = null, date = new Date() }, measure) {
  const { logo: mark, about, address } = HEADS[head] || HEADS.office;
  const pages = [];
  let page;
  let y;

  const write = (words, { x = SIDE, at = y, size = SIZE, bold = false, colour = INK, right = false } = {}) =>
    page.push({ kind: "text", words, x: right ? RIGHT - measure(words, size, bold) : x, y: at, size, bold, colour });
  const box = (x, at, width, height, colour) => page.push({ kind: "box", x, y: at, width, height, colour });
  const turn = () => {
    page = [];
    pages.push(page);
    y = 78;
  };
  const wrap = (words, size, width, bold = false) => {
    const fits = (part) => measure(part, size, bold) <= width;
    const lines = [];
    for (const paragraph of words.split("\n")) {
      let line = "";
      for (const typed of paragraph.split(/ +/)) {
        let word = typed;
        if (fits(line ? `${line} ${word}` : word)) {
          line = line ? `${line} ${word}` : word;
          continue;
        }
        if (line) lines.push(line);
        // A long web address may be wider than the page.
        while (!fits(word)) {
          let cut = word.length - 1;
          while (cut > 1 && !fits(word.slice(0, cut))) cut--;
          lines.push(word.slice(0, cut));
          word = word.slice(cut);
        }
        line = word;
      }
      lines.push(line);
    }
    return lines;
  };

  turn();
  const scale = 258 / logo.width; // the same for both, so the letters are one size
  const top = 52;
  box(SIDE, top, mark.bar.width * scale, mark.height * scale, BLUE);
  page.push({ kind: "logo", x: SIDE - (mark.along || 0) * scale, y: top, scale, shape: mark.words });
  write(ADDRESS, { at: top + 9.5, size: 9, colour: GREY, right: true });
  write(SITE, { at: top + 23, size: 9, colour: GREY, right: true });
  box(SIDE, top + 42.6, RIGHT - SIDE, 1.4, BLUE);

  y = top + 82;
  write(date.toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "Europe/London" }), { right: true });
  for (const line of wrap(name, SIZE, 300, true)) {
    write(line, { bold: true });
    y += LINE;
  }
  for (const line of email ? wrap(email, 10, 300) : []) {
    write(line, { size: 10, colour: GREY });
    y += LINE;
  }
  y += 24;

  const fit = signature && Math.min(170 / signature.width, 62 / signature.height);
  const drawn = signature && { width: signature.width * fit, height: signature.height * fit };
  const ending = (drawn ? drawn.height + 14 : 30) + LINE;
  const wide = RIGHT - SIDE;
  const gap = LINE * 0.62;
  const need = (height) => y + height > LAST && turn();
  const filled = blocks.filter((block) => !isEmpty(block)).map((block) => ({ ...block, text: tidy(block.text || "") }));
  filled.forEach((block, at) => {
    const last = at === filled.length - 1;
    if (block.type === "text") {
      const lines = wrap(block.text, SIZE, wide);
      lines.forEach((line, i) => {
        // The last lines stay with the signature, rather than leaving it alone.
        need(!last ? 0 : i === lines.length - 2 ? LINE * 2 + ending : i === lines.length - 1 ? LINE + ending : 0);
        if (line) write(line);
        y += line ? LINE : gap;
      });
    }
    if (block.type === "heading") {
      // Never alone at the foot of a page.
      need(LINE * 3);
      if (at) y += 5;
      for (const line of wrap(block.text, 14, wide, true)) {
        write(line, { size: 14, bold: true });
        y += 19;
      }
      y -= 5;
    }
    if (block.type === "list") {
      for (const item of block.text.split("\n").filter((line) => line.trim())) {
        wrap(item.trim(), SIZE, wide - 18).forEach((line, i) => {
          need(0);
          if (!i) write("•", { x: SIDE + 3, colour: BLUE, bold: true });
          write(line, { x: SIDE + 18 });
          y += LINE;
        });
        y += 2.5;
      }
      y -= 2.5;
    }
    if (block.type === "quote") {
      for (const line of wrap(block.text, 13, wide - 20)) {
        need(6);
        box(SIDE, y - 14.5, 2.6, 20, BLUE);
        write(line, { x: SIDE + 18, size: 13, colour: "#424245" });
        y += 20;
      }
    }
    if (block.type === "line") {
      need(0);
      box(SIDE, y - 5, wide, 0.8, "#c7c7cc");
      y += LINE * 0.7;
    }
    if (block.type === "picture") {
      const shape = block.size.width / block.size.height;
      const width = Math.min(wide, 270 * shape);
      need(width / shape);
      page.push({ kind: "picture", x: SIDE, y: y - 10, width, height: width / shape, id: block.id });
      y += width / shape + LINE - 7;
    }
    if (!last) y += gap;
  });
  need(ending);
  if (drawn) {
    page.push({ kind: "signature", x: SIDE, y: y - 4, ...drawn });
    y += drawn.height + 14;
  } else {
    y += 26;
  }
  write("Zak Farnworth", { bold: true });

  pages.forEach((sheet, i) => {
    page = sheet;
    box(SIDE, PAGE.height - 56.7, RIGHT - SIDE, 0.7, "#d2d2d7");
    const at = PAGE.height - 40;
    const size = 8.5;
    if (about) write(about, { at, size, colour: GREY });
    const x = SIDE + (about ? measure(about, size, false) : 0);
    write(address, { x, at, size, colour: DEEP });
    page.push({ kind: "link", x, y: at - size, width: measure(address, size, false), height: size * 1.4, href: `https://${address}` });
    if (pages.length > 1) write(`Page ${i + 1} of ${pages.length}`, { at, size, colour: GREY, right: true });
  });
  return pages;
}
