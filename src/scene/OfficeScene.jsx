import React, { useEffect, useMemo, useRef } from "react";
import WindowLight from "../components/WindowLight.jsx";
import { imageProps } from "../storyblok.js";
import { deskLayers } from "./desk.js";

// Where the frames hang, as percentages: [left, top, width, height] of the
// group on the wall, which is 538 by 292 in the 1600 by 1000 drawing.
const share = ([x, y, w, h], across, down) => ({ left: `${(x / across) * 100}%`, top: `${(y / down) * 100}%`, width: `${(w / across) * 100}%`, height: `${(h / down) * 100}%` });
const WALL = [
  [0, 0, 156, 88],
  [0, 102, 156, 88],
  [0, 204, 156, 88],
  [172, 0, 166, 292],
  [354, 0, 184, 104],
  [354, 118, 184, 174],
].map((frame) => share(frame, 538, 292));
// The next one stands on the desk.
const ON_DESK = share([766, 696, 74, 52], 1600, 1000);

function Frame({ photo, onOpen, dark, className, style }) {
  const props = imageProps(photo, "220px");
  const picture = <img {...props} className="w-full h-full object-cover" style={{ ...props?.style, filter: dark ? "brightness(0.72) saturate(0.9)" : undefined }} />;
  return (
    <button type="button" onClick={onOpen} aria-label={`Photo: ${photo.alt || "open it"}`} className={`desk-frame ${className} motion-safe:hover:scale-[1.06] hover:z-10 focus-visible:z-10`} style={style}>{picture}</button>
  );
}

function Desk({ hour, photos, onPhoto }) {
  const box = useRef(null);
  // The sky only changes every few minutes, so the drawing isn't made more often.
  const step = Math.floor(hour * 6) / 6;
  const layers = useMemo(() => deskLayers(step), [step]);
  // Nothing moves while it is out of sight.
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => box.current?.classList.toggle("is-still", !entry.isIntersecting));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  const dark = hour < 8 || hour > 17.3;
  return (
    <div ref={box} className="desk absolute inset-0 overflow-hidden" style={{ "--hour": `${(hour % 12) * 30}deg`, "--minute": `${(hour % 1) * 360}deg` }}>
      <div className="desk-room">
        {layers.map((layer, at) => (
          <svg key={at} aria-hidden="true" viewBox="0 0 1600 1000" className="absolute inset-0 w-full h-full pointer-events-none" dangerouslySetInnerHTML={{ __html: layer }} />
        ))}
        {photos[WALL.length] && <Frame photo={photos[WALL.length]} onOpen={() => onPhoto(WALL.length)} dark={dark} className="desk-frame-small" style={ON_DESK} />}
      </div>
      <div className="desk-wall">
        {WALL.map((style, at) => photos[at] && <Frame key={at} photo={photos[at]} onOpen={() => onPhoto(at)} dark={dark} style={style} className="" />)}
      </div>
    </div>
  );
}

/** The office: the desk, or the light through the window. */
export default function OfficeScene({ scene, hour, photos, onPhoto }) {
  return scene === "window" ? <WindowLight hour={hour} /> : <Desk hour={hour} photos={photos} onPhoto={onPhoto} />;
}

const NAMES = { desk: "Desk", window: "Window" };
export const SceneSwitch = ({ scene, onChange, className = "" }) => (
  <div role="group" aria-label="Show the" className={`flex gap-0.5 p-1 rounded-full text-white bg-black/60 ${className}`}>
    {Object.entries(NAMES).map(([key, name]) => (
      <button key={key} type="button" onClick={() => onChange(key)} aria-pressed={scene === key} className={`px-4 min-h-[40px] rounded-full text-[14px] font-medium transition-colors ${scene === key ? "bg-white text-black" : "hover:bg-white/15"}`}>{name}</button>
    ))}
  </div>
);
