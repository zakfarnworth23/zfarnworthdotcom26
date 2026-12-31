import React, { useEffect, useRef, useState } from "react";

const KEPT = "letter-signature";
const INK = [20, 33, 61];
const WAYS = { draw: "Draw", photo: "Photo", type: "Type", none: "None" };

// Cuts a canvas down to its ink and returns it as a PNG, or null if it is blank.
function trimmed(canvas) {
  const { width, height } = canvas;
  if (!width || !height) return null;
  const { data } = canvas.getContext("2d").getImageData(0, 0, width, height);
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < 24) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right - left < 8) return null;
  const pad = 6;
  const out = document.createElement("canvas");
  const [w, h] = [right - left + pad * 2, bottom - top + pad * 2];
  const scale = Math.min(1, 900 / w, 400 / h);
  out.width = Math.round(w * scale);
  out.height = Math.round(h * scale);
  out.getContext("2d").drawImage(canvas, left - pad, top - pad, w, h, 0, 0, out.width, out.height);
  return out.toDataURL("image/png");
}

/** Takes the paper out of a photo of a signature, leaving only the ink. */
async function inkFrom(file) {
  const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1200 / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  const width = (canvas.width = Math.round(picture.width * scale));
  const height = (canvas.height = Math.round(picture.height * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(picture, 0, 0, width, height);
  const image = context.getImageData(0, 0, width, height);
  const { data } = image;
  const light = new Float32Array(width * height);
  for (let i = 0; i < light.length; i++) light[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
  // How bright the paper is near each spot, as a photo is rarely lit evenly.
  const sums = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += light[y * width + x];
      sums[(y + 1) * (width + 1) + x + 1] = sums[y * (width + 1) + x + 1] + row;
    }
  }
  const reach = Math.max(12, Math.round(width / 18));
  for (let y = 0; y < height; y++) {
    const [y0, y1] = [Math.max(0, y - reach), Math.min(height, y + reach)];
    for (let x = 0; x < width; x++) {
      const [x0, x1] = [Math.max(0, x - reach), Math.min(width, x + reach)];
      const at = (px, py) => sums[py * (width + 1) + px];
      const paper = (at(x1, y1) - at(x0, y1) - at(x1, y0) + at(x0, y0)) / ((x1 - x0) * (y1 - y0));
      const dark = (paper - light[y * width + x]) / Math.max(40, paper);
      const i = (y * width + x) * 4;
      [data[i], data[i + 1], data[i + 2]] = INK;
      data[i + 3] = Math.max(0, Math.min(1, (dark - 0.16) / 0.2)) * 255;
    }
  }
  context.putImageData(image, 0, 0);
  return trimmed(canvas);
}

function typed(name) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 220;
  const context = canvas.getContext("2d");
  context.font = `italic 300 110px "Inter Web", -apple-system, "Segoe UI", sans-serif`;
  context.fillStyle = `rgb(${INK})`;
  context.fillText(name, 20, 140);
  return trimmed(canvas);
}

/** A box to sign in with a finger, a pencil or the mouse. */
function Pad({ onChange }) {
  const canvas = useRef(null);
  const [empty, setEmpty] = useState(true);
  useEffect(() => {
    const element = canvas.current;
    const context = element.getContext("2d");
    const scale = Math.max(2, window.devicePixelRatio || 1);
    element.width = element.clientWidth * scale;
    element.height = element.clientHeight * scale;
    context.scale(scale, scale);
    context.lineCap = context.lineJoin = "round";
    context.strokeStyle = `rgb(${INK})`;
    let last = null;
    const place = (event) => {
      const box = element.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top, time: event.timeStamp };
    };
    const down = (event) => {
      if (event.button) return;
      element.setPointerCapture(event.pointerId);
      last = { ...place(event), width: 2.4 };
      last.middle = last;
      context.beginPath();
      context.arc(last.x, last.y, 1.1, 0, 7);
      context.fillStyle = context.strokeStyle;
      context.fill();
      setEmpty(false);
    };
    const move = (event) => {
      if (!last) return;
      const steps = event.getCoalescedEvents?.() || [];
      for (const step of steps.length ? steps : [event]) {
        const now = place(step);
        // A quick stroke is thinner, as with a pen.
        const speed = Math.hypot(now.x - last.x, now.y - last.y) / Math.max(1, now.time - last.time);
        now.width = last.width * 0.75 + Math.max(1.3, 3.1 - speed * 0.9) * 0.25;
        now.middle = { x: (last.x + now.x) / 2, y: (last.y + now.y) / 2 };
        context.lineWidth = now.width;
        context.beginPath();
        context.moveTo(last.middle.x, last.middle.y);
        context.quadraticCurveTo(last.x, last.y, now.middle.x, now.middle.y);
        context.stroke();
        last = now;
      }
    };
    const up = () => {
      if (!last) return;
      last = null;
      onChange(trimmed(element));
    };
    const listen = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up };
    Object.entries(listen).forEach(([name, act]) => element.addEventListener(name, act));
    return () => Object.entries(listen).forEach(([name, act]) => element.removeEventListener(name, act));
  }, []);
  return (
    <>
      <canvas ref={canvas} aria-label="Sign here" role="img" className="absolute inset-0 w-full h-full touch-none cursor-crosshair" />
      {empty && <span className="pointer-events-none text-[17px] text-[#6e6e73]">Sign here</span>}
    </>
  );
}

function remembered() {
  try {
    return localStorage.getItem(KEPT);
  } catch {
    return null;
  }
}

/** Lets Zak sign a letter. `onChange` gets a PNG, or null for none. */
export default function SignatureBox({ onChange }) {
  const [image, setImage] = useState(remembered);
  const [way, setWay] = useState("draw");
  const [round, setRound] = useState(0);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    onChange(image);
  }, [image]);

  const use = (png, keep = true) => {
    setImage(png);
    if (!keep) return;
    try {
      if (png) localStorage.setItem(KEPT, png);
      else localStorage.removeItem(KEPT);
    } catch {
      // Storage is off: it just won't be remembered.
    }
  };
  const choose = (next) => {
    setWay(next);
    setProblem("");
    setRound(round + 1);
    if (next === "none") setImage(null);
    else if (next === "type") document.fonts.load('italic 300 110px "Inter Web"').finally(() => setImage(typed("Zak Farnworth")));
    else setImage(remembered());
  };
  const clear = () => {
    use(null);
    setRound(round + 1);
  };
  const [drawing, setDrawing] = useState(!image);
  useEffect(() => setDrawing(!image), [round]);

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <h2 className="text-[21px] font-semibold tracking-[-0.02em]">Signature</h2>
        <div role="group" aria-label="How to sign" className="flex gap-6 text-[17px]">
          {Object.entries(WAYS).map(([key, name]) => (
            <button key={key} type="button" onClick={() => choose(key)} aria-pressed={way === key} className={`min-h-[44px] border-b-2 ${way === key ? "font-semibold border-current" : "text-apple-subtext border-transparent"}`}>
              {name}
            </button>
          ))}
        </div>
      </div>
      {way !== "none" && (
        // Always white, as the paper is.
        <div className="relative mt-3 h-[190px] grid place-items-center overflow-hidden bg-white border border-apple-border">
          {way === "draw" && drawing ? (
            <Pad key={round} onChange={use} />
          ) : way === "photo" && !image ? (
            <label className="px-6 py-3 rounded-full text-[17px] font-medium text-white bg-apple-button cursor-pointer focus-within:outline focus-within:outline-2">
              Choose or take a photo
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={async ({ target }) => {
                  const png = target.files[0] && (await inkFrom(target.files[0]).catch(() => null));
                  setProblem(png ? "" : "No signature found. Use a dark pen on plain white paper, in good light.");
                  if (png) use(png);
                }}
              />
            </label>
          ) : (
            image && <img src={image} alt="Your signature" className="max-w-[80%] max-h-[130px]" />
          )}
          {way !== "type" && image && (
            <button type="button" onClick={clear} className="absolute top-1 right-2 px-3 min-h-[44px] text-[15px] text-[#0066cc] hover:underline">Clear</button>
          )}
        </div>
      )}
      <p role="status" className="mt-3 text-[15px] text-apple-subtext">
        {problem || (way === "draw" || way === "photo" ? "Kept in this browser only, ready for next time. Clear removes it." : "")}
      </p>
    </section>
  );
}
