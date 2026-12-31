// Letters sent in reply to the contact form (api/letter.js): the private links
// in the emails Zak gets, and the PDF itself.
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb } from 'pdf-lib';
import { logo } from './logo.js';

const DAYS = 30;
export const ADDRESS = 'contact@farnworth.org.uk';

// The person's details travel inside the link, sealed so that they can be
// neither read nor changed. Nothing is stored.
const keyFrom = (secret) => createHmac('sha256', secret).update('letter link').digest();

export function sealLink({ name, email }, secret, now = Date.now()) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyFrom(secret), iv);
  const text = JSON.stringify({ name, email, until: now + DAYS * 86400000 });
  const sealed = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), sealed]).toString('base64url');
}

/** Who a link is for, or null if it isn't one of ours or has run out. */
export function openLink(link, secret, now = Date.now()) {
  try {
    const bytes = Buffer.from(String(link), 'base64url');
    const cipher = createDecipheriv('aes-256-gcm', keyFrom(secret), bytes.subarray(0, 12), { authTagLength: 16 });
    cipher.setAuthTag(bytes.subarray(12, 28));
    const text = Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString('utf8');
    const { name, email, until } = JSON.parse(text);
    return until > now ? { name, email } : null;
  } catch {
    return null;
  }
}

const colour = (hex) => rgb(...[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255));
const INK = colour('#1d1d1f');
const GREY = colour('#6e6e73');
const BLUE = colour(logo.bar.colour);
const [WIDTH, HEIGHT] = [595.28, 841.89]; // A4, in points
const SIDE = 62;
const BOTTOM = 92;
const SIZE = 11;
const LINE = 17.5;

// Written out rather than built from a variable, so that Vercel packs the files.
let fonts;
const loadFonts = () =>
  (fonts ||= Promise.all([
    readFile(new URL('./fonts/inter-400.ttf', import.meta.url)),
    readFile(new URL('./fonts/inter-600.ttf', import.meta.url)),
  ]));

/** Any characters the letter's font doesn't have, such as emoji. */
export async function unprintable(text) {
  const font = fontkit.create((await loadFonts())[0]);
  return [...new Set([...text].filter((c) => !/\s/.test(c) && !font.hasGlyphForCodePoint(c.codePointAt(0))))];
}

function wrap(text, font, size, width) {
  const lines = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const typed of paragraph.split(/ +/)) {
      let word = typed;
      const fits = (words) => font.widthOfTextAtSize(words, size) <= width;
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
}

/** The letter as a PDF. `signature` is a PNG, or null for just the name. */
export async function makeLetter({ name, email, text, signature = null, date = new Date() }) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  // Whole, as trimming them here loses letters. The files in build/fonts are
  // already cut down to European alphabets.
  const [regular, bold] = await Promise.all((await loadFonts()).map((bytes) => pdf.embedFont(bytes)));
  pdf.setTitle(`Letter to ${name}`);
  pdf.setAuthor('Office of Zak Farnworth');
  pdf.setLanguage('en-GB');

  let page;
  let y;
  const write = (words, { x = SIDE, at = y, size = SIZE, font = regular, color = INK, right } = {}) =>
    page.drawText(words, { x: right ? WIDTH - SIDE - font.widthOfTextAtSize(words, size) : x, y: at, size, font, color });
  const turn = () => {
    page = pdf.addPage([WIDTH, HEIGHT]);
    y = HEIGHT - 78;
  };

  turn();
  const scale = 258 / logo.width;
  const top = HEIGHT - 52;
  page.drawRectangle({ x: SIDE, y: top - logo.height * scale, width: logo.bar.width * scale, height: logo.height * scale, color: BLUE });
  page.drawSvgPath(logo.words, { x: SIDE, y: top, scale, color: rgb(0, 0, 0) });
  write(ADDRESS, { at: top - 9.5, size: 9, color: GREY, right: true });
  write('www.farnworth.org.uk', { at: top - 23, size: 9, color: GREY, right: true });
  page.drawRectangle({ x: SIDE, y: top - 44, width: WIDTH - SIDE * 2, height: 1.4, color: BLUE });

  y = top - 82;
  const day = date.toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'Europe/London' });
  write(day, { right: true });
  const [first, ...more] = wrap(name, bold, SIZE, 300);
  for (const line of [first, ...more]) {
    write(line, { font: bold });
    y -= LINE;
  }
  for (const line of wrap(email, regular, 10, 300)) {
    write(line, { size: 10, color: GREY });
    y -= LINE;
  }
  y -= 24;

  const lines = wrap(text.trim(), regular, SIZE, WIDTH - SIDE * 2);
  const picture = signature && (await pdf.embedPng(signature));
  const drawn = picture && picture.scaleToFit(170, 62);
  const ending = (drawn ? drawn.height + 14 : 30) + LINE;
  lines.forEach((line, i) => {
    // The last lines stay with the signature, rather than leaving it alone.
    const room = i === lines.length - 2 ? LINE * 2 + ending : i === lines.length - 1 ? LINE + ending : 0;
    if (y - room < BOTTOM) turn();
    if (line) write(line);
    y -= line ? LINE : LINE * 0.62;
  });
  if (drawn) {
    y -= drawn.height - 4;
    page.drawImage(picture, { x: SIDE, y, ...drawn });
    y -= 18;
  } else {
    y -= 26;
  }
  write('Zak Farnworth', { font: bold });

  const pages = pdf.getPages();
  pages.forEach((sheet, i) => {
    page = sheet;
    page.drawRectangle({ x: SIDE, y: 56, width: WIDTH - SIDE * 2, height: 0.7, color: colour('#d2d2d7') });
    write('Office of Zak Farnworth', { at: 40, size: 8.5, color: GREY });
    write(pages.length > 1 ? `Page ${i + 1} of ${pages.length}` : 'www.farnworth.org.uk', { at: 40, size: 8.5, color: GREY, right: true });
  });
  return Buffer.from(await pdf.save());
}
