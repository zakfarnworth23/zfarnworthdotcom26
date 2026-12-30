import React, { useEffect, useRef } from "react";

const HIGH = 96; // cells from top to bottom; the width follows the screen
const FRAME = 1000 / 24;

// From cold to white hot.
const COLOURS = [[0, 5, 8, 7], [0.12, 8, 40, 28], [0.35, 14, 105, 58], [0.6, 46, 196, 92], [0.82, 158, 244, 132], [1, 244, 255, 224]];
const palette = Array.from({ length: 256 }, (_, i) => {
  const heat = i / 255;
  const at = COLOURS.findIndex(([stop]) => stop >= heat);
  const [high, ...to] = COLOURS[at];
  const [low, ...from] = COLOURS[Math.max(0, at - 1)];
  const part = high === low ? 1 : (heat - low) / (high - low);
  return to.map((value, c) => Math.round(from[c] + (value - from[c]) * part));
});

/**
 * "404" on fire. Rubbing it with a finger or the mouse puts it out. `onOut`
 * hears when the last of it goes; it catches light again a little later.
 */
export default function BurningNumber({ onOut, onRelight, className = "" }) {
  const canvas = useRef(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element.getContext("2d");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let wide, heat, fuel, total, image, frame, last = 0, out = false, relight;

    // The shape of the number, which is what burns.
    const light = () => {
      wide = Math.max(60, Math.round((element.clientWidth / element.clientHeight) * HIGH));
      element.width = wide;
      element.height = HIGH;
      const drawing = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      drawing.canvas.width = wide;
      drawing.canvas.height = HIGH;
      const size = Math.min(HIGH * 0.74, wide * 0.44);
      drawing.font = `800 ${size}px "Inter Web", -apple-system, "Segoe UI", sans-serif`;
      drawing.textAlign = "center";
      drawing.fillText("404", wide / 2, HIGH * 0.9);
      const ink = drawing.getImageData(0, 0, wide, HIGH).data;
      fuel = Float32Array.from({ length: wide * HIGH }, (_, i) => (ink[i * 4 + 3] > 128 ? 1 : 0));
      total = fuel.reduce((sum, value) => sum + value, 0);
      heat = new Float32Array(wide * HIGH);
      image = context.createImageData(wide, HIGH);
    };

    const burn = () => {
      for (let y = 0; y < HIGH; y++) {
        for (let x = 0; x < wide; x++) {
          const i = y * wide + x;
          // Heat drifts up and sideways, losing a little on the way.
          const from = Math.min(wide - 1, Math.max(0, x + Math.round((Math.random() - 0.5) * 2.6)));
          const risen = y < HIGH - 1 ? heat[(y + 1) * wide + from] - Math.random() * 0.085 : 0;
          const own = fuel[i] > 0.5 ? 0.5 + Math.random() * 0.5 : 0;
          heat[i] = Math.max(0, risen, own);
        }
      }
    };

    const paint = () => {
      for (let i = 0; i < heat.length; i++) {
        const [r, g, b] = palette[Math.round(Math.min(1, heat[i]) * 255)];
        // What has been put out stays faintly visible, like ash.
        const ash = fuel[i] === 0.25 ? 26 : 0;
        image.data.set([Math.max(r, ash), Math.max(g, ash + 8), Math.max(b, ash + 4), 255], i * 4);
      }
      context.putImageData(image, 0, 0);
    };

    const step = (now) => {
      frame = requestAnimationFrame(step);
      if (now - last < FRAME) return;
      last = now;
      burn();
      paint();
    };

    const rub = (event) => {
      if (calm || out) return;
      const box = element.getBoundingClientRect();
      const cx = ((event.clientX - box.left) / box.width) * wide;
      const cy = ((event.clientY - box.top) / box.height) * HIGH;
      const reach = 9;
      let left = 0;
      for (let i = 0; i < fuel.length; i++) {
        if (fuel[i] !== 1) continue;
        if (Math.hypot((i % wide) - cx, Math.floor(i / wide) - cy) < reach) fuel[i] = 0.25;
        else left++;
      }
      if (left < total * 0.04) {
        out = true;
        fuel = fuel.map((value) => (value ? 0.25 : 0));
        onOut?.();
        relight = setTimeout(() => {
          out = false;
          fuel = fuel.map((value) => (value ? 1 : 0));
          onRelight?.();
        }, 7000);
      }
    };

    const start = () => {
      light();
      for (let i = 0; i < 60; i++) burn();
      paint();
    };
    start();
    // Once more in the right lettering, if that arrives late.
    document.fonts?.ready.then(() => element.isConnected && start());
    const resize = new ResizeObserver(() => Math.abs(wide - (element.clientWidth / element.clientHeight) * HIGH) > 2 && start());
    resize.observe(element);
    // Only burns while it can be seen.
    const watch = new IntersectionObserver(([{ isIntersecting }]) => {
      cancelAnimationFrame(frame);
      if (isIntersecting && !calm) frame = requestAnimationFrame(step);
    });
    watch.observe(element);
    element.addEventListener("pointermove", rub);
    element.addEventListener("pointerdown", rub);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(relight);
      resize.disconnect();
      watch.disconnect();
      element.removeEventListener("pointermove", rub);
      element.removeEventListener("pointerdown", rub);
    };
  }, []);

  return <canvas ref={canvas} aria-hidden="true" className={`block w-full [image-rendering:pixelated] touch-pan-y cursor-crosshair ${className}`} />;
}
