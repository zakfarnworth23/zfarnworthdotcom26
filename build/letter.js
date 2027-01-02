// Letters sent in reply to the contact form (api/letter.js): the private links
// in the emails Zak gets, and the PDF itself.
import { readFile } from 'node:fs/promises';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, PDFString, rgb } from 'pdf-lib';
import { layOut, PAGE } from '../src/letter/layout.js';
import { seal, unseal } from './seal.js';

const DAYS = 30;

// The person's details travel inside the link, sealed so that they can be
// neither read nor changed. Nothing is stored.
const purpose = 'letter link';
export const sealLink = ({ name, email }, secret, now = Date.now()) =>
  seal({ name, email }, { secret, purpose, until: now + DAYS * 86400000 });

/** Who a link is for, or null if it isn't one of ours or has run out. */
export const openLink = (link, secret) => unseal(link, { secret, purpose });

const colour = (hex) => rgb(...[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255));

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

/**
 * The letter as a PDF. `signature` is a PNG, or null for just the name. Pictures in
 * its blocks have `bytes`, and `png` if they aren't a JPEG.
 */
export async function makeLetter({ signature = null, blocks, ...letter }) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  // Whole, as trimming them here loses letters. The files in build/fonts are
  // already cut down to European alphabets.
  const [regular, bold] = await Promise.all((await loadFonts()).map((bytes) => pdf.embedFont(bytes)));
  pdf.setTitle(`Letter to ${letter.name}`);
  pdf.setAuthor(letter.head === 'personal' ? 'Zak Farnworth' : 'Office of Zak Farnworth');
  pdf.setLanguage('en-GB');

  const picture = signature && (await pdf.embedPng(signature));
  const fontOf = (isBold) => (isBold ? bold : regular);
  const pictures = {};
  for (const block of blocks || []) {
    if (block.type === 'picture') pictures[block.id] = await (block.png ? pdf.embedPng(block.bytes) : pdf.embedJpg(block.bytes));
  }
  const filled = blocks?.map((block) => (block.type === 'picture' ? { ...block, src: true, size: pictures[block.id] } : block));
  const pages = layOut({ ...letter, ...(filled && { blocks: filled }), signature: picture }, (words, size, isBold) => fontOf(isBold).widthOfTextAtSize(words, size));
  for (const things of pages) {
    const page = pdf.addPage([PAGE.width, PAGE.height]);
    // A PDF measures from the bottom.
    for (const { kind, x, y, width, height, ...thing } of things) {
      const up = PAGE.height - y;
      if (kind === 'text') page.drawText(thing.words, { x, y: up, size: thing.size, font: fontOf(thing.bold), color: colour(thing.colour) });
      if (kind === 'box') page.drawRectangle({ x, y: up - height, width, height, color: colour(thing.colour) });
      if (kind === 'logo') page.drawSvgPath(thing.shape, { x, y: up, scale: thing.scale, color: rgb(0, 0, 0) });
      if (kind === 'link') {
        const area = { Type: 'Annot', Subtype: 'Link', Rect: [x, up - height, x + width, up], Border: [0, 0, 0] };
        page.node.addAnnot(pdf.context.register(pdf.context.obj({ ...area, A: { Type: 'Action', S: 'URI', URI: PDFString.of(thing.href) } })));
      }
      if (kind === 'signature') page.drawImage(picture, { x, y: up - height, width, height });
      if (kind === 'picture') page.drawImage(pictures[thing.id], { x, y: up - height, width, height });
    }
  }
  return Buffer.from(await pdf.save());
}
