import { useEffect, useState } from "react";
import { hasOver, isComposed, overOf, SHAPES } from "./over.js";

// Words over a picture, and how it is cropped. Outlook can't put words on top of a
// picture, so they are drawn into it here, and every email app shows the same. The
// picture as it was chosen is kept, so that both can be changed later.

const WIDTH = 1280; // twice what it is shown at
const MOST = 420_000;
const FACE = '"Inter Web", -apple-system, "Segoe UI", Helvetica, Arial, sans-serif';
const SIZES = { small: 66, normal: 96, large: 132 };

const load = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The picture couldn't be opened"));
    image.src = src;
  });

function wrap(pen, words, width) {
  const lines = [];
  for (const part of words.trim().split("\n")) {
    let line = "";
    for (const word of part.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && pen.measureText(next).width > width) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

/** The picture with its crop and words drawn in, as a JPEG in a data address. */
export async function compose(block) {
  const over = overOf(block);
  const image = await load(block.src);
  await Promise.all([document.fonts.load(`600 90px "Inter Web"`), document.fonts.load(`400 40px "Inter Web"`)]).catch(() => {});
  const [wide, high] = [image.naturalWidth, image.naturalHeight];
  const shape = SHAPES[block.shape] || wide / high;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = Math.round(WIDTH / shape);
  const pen = canvas.getContext("2d");
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  // As much of it as fits the shape. `slide` is how far down to look, from 0 to 100.
  const cut = { width: Math.min(wide, high * shape), height: Math.min(high, wide / shape) };
  pen.drawImage(image, (wide - cut.width) / 2, ((high - cut.height) * (block.slide ?? 50)) / 100, cut.width, cut.height, 0, 0, canvas.width, canvas.height);

  if (hasOver(block)) {
    const side = 80;
    const room = canvas.width - side * 2;
    let scale = 1;
    let laid;
    // Long words are made smaller until they fit.
    for (let tries = 0; tries < 14; tries++) {
      const big = SIZES[over.size] * scale;
      const small = Math.max(26, big * 0.38);
      pen.font = `600 ${big}px ${FACE}`;
      if ("letterSpacing" in pen) pen.letterSpacing = `${-big * 0.035}px`;
      const title = over.title.trim() ? wrap(pen, over.title, room) : [];
      const fits = title.every((line) => pen.measureText(line).width <= room);
      pen.font = `400 ${small}px ${FACE}`;
      if ("letterSpacing" in pen) pen.letterSpacing = "0px";
      const text = over.text.trim() ? wrap(pen, over.text, room) : [];
      const gap = title.length && text.length ? small * 0.55 : 0;
      laid = { big, small, title, text, gap, height: title.length * big * 1.06 + gap + text.length * small * 1.4 };
      if (fits && laid.height <= canvas.height - 72) break;
      scale *= 0.88;
    }
    // `up` is how far up the picture the words sit, from 0 to 100.
    const edge = 44;
    const top = edge + Math.max(0, canvas.height - edge * 2 - laid.height) * (1 - over.up / 100);
    if (over.shade) {
      const dark = over.colour === "white";
      const tone = (strength) => `rgba(${dark ? "0,0,0" : "255,255,255"},${strength})`;
      const shade = pen.createLinearGradient(0, 0, 0, canvas.height);
      const at = (y) => Math.min(1, Math.max(0, y / canvas.height));
      const reach = canvas.height * 0.28;
      shade.addColorStop(0, tone(top < canvas.height * 0.3 ? 0.55 : 0.05));
      shade.addColorStop(at(top - reach), tone(top < canvas.height * 0.3 ? 0.55 : 0.08));
      shade.addColorStop(at(top), tone(0.55));
      shade.addColorStop(at(top + laid.height), tone(0.6));
      shade.addColorStop(at(top + laid.height + reach), tone(top + laid.height > canvas.height * 0.7 ? 0.6 : 0.08));
      shade.addColorStop(1, tone(top + laid.height > canvas.height * 0.7 ? 0.62 : 0.05));
      pen.fillStyle = shade;
      pen.fillRect(0, 0, canvas.width, canvas.height);
    }
    pen.fillStyle = over.colour === "white" ? "#ffffff" : "#1d1d1f";
    pen.textAlign = over.align === "center" ? "center" : "left";
    const x = over.align === "center" ? canvas.width / 2 : side;
    let y = top;
    pen.font = `600 ${laid.big}px ${FACE}`;
    if ("letterSpacing" in pen) pen.letterSpacing = `${-laid.big * 0.035}px`;
    for (const line of laid.title) {
      pen.fillText(line, x, y + laid.big * 0.84);
      y += laid.big * 1.06;
    }
    y += laid.gap;
    pen.font = `400 ${laid.small}px ${FACE}`;
    if ("letterSpacing" in pen) pen.letterSpacing = "0px";
    for (const line of laid.text) {
      pen.fillText(line, x, y + laid.small * 1.02);
      y += laid.small * 1.4;
    }
  }
  for (const quality of [0.86, 0.76, 0.64, 0.5]) {
    const data = canvas.toDataURL("image/jpeg", quality);
    if (data.length <= MOST) return data;
  }
  return canvas.toDataURL("image/jpeg", 0.38);
}

// Those drawn lately, so that undo and the other pages have them at once.
const done = new Map();
const keyOf = ({ src, over, shape, slide }) => JSON.stringify([src.length, src.slice(-200), src.startsWith("data:") ? "" : src, over, shape, slide]);

/** A newsletter's blocks, with `drawn` on each picture that has something drawn into it. */
export function useComposed(blocks) {
  const [, redraw] = useState(0);
  useEffect(() => {
    let gone = false;
    const wait = setTimeout(async () => {
      for (const block of blocks.filter(isComposed)) {
        const key = keyOf(block);
        if (done.has(key)) continue;
        const drawn = await compose(block).catch(() => null);
        if (gone) return;
        if (done.size > 30) done.delete(done.keys().next().value);
        done.set(key, drawn);
        redraw((count) => count + 1);
      }
    }, 60);
    return () => {
      gone = true;
      clearTimeout(wait);
    };
  }, [blocks]);
  return blocks.map((block) => {
    if (!isComposed(block)) return block;
    const drawn = done.get(keyOf(block));
    return drawn ? { ...block, drawn } : block;
  });
}
