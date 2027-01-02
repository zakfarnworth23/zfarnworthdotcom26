import React, { useEffect, useMemo, useState } from "react";
import regularFont from "../../build/fonts/inter-400.ttf?url";
import boldFont from "../../build/fonts/inter-600.ttf?url";
import { layOut, PAGE } from "./layout.js";

const FONT = "Letter";
const weight = (bold) => (bold ? 600 : 400);
let loading;
// The very files that go into the PDF, so that the lines break the same way.
const loadFonts = () =>
  (loading ||= Promise.all(
    [[regularFont, false], [boldFont, true]].map(([file, bold]) => {
      const face = new FontFace(FONT, `url(${file})`, { weight: String(weight(bold)) });
      document.fonts.add(face);
      return face.load();
    })
  ));

const pen = document.createElement("canvas").getContext("2d");
function measure(words, size, bold) {
  pen.font = `${weight(bold)} 1000px ${FONT}`;
  pen.fontKerning = "none";
  return (pen.measureText(words).width * size) / 1000;
}

/** The letter as it will arrive, redrawn as it is written. */
export default function LetterPreview({ person, blocks, head, signature }) {
  const [ready, setReady] = useState(false);
  const [size, setSize] = useState(null);
  useEffect(() => {
    loadFonts().finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (!signature) return setSize(null);
    let gone = false;
    const image = new Image();
    image.onload = () => !gone && setSize({ width: image.naturalWidth, height: image.naturalHeight });
    image.src = signature;
    return () => {
      gone = true;
    };
  }, [signature]);
  const shape = signature ? size : null;
  const pages = useMemo(() => (ready ? layOut({ ...person, blocks, head, signature: shape }, measure) : [[]]), [ready, person, blocks, head, shape]);

  return (
    <div className="grid gap-6 justify-items-center">
      {pages.map((things, i) => (
        <svg key={i} viewBox={`0 0 ${PAGE.width} ${PAGE.height}`} role="img" aria-label={`Preview, page ${i + 1} of ${pages.length}`} className="letter-sheet block w-full bg-white shadow-[0_8px_36px_rgb(0_0_0/0.16)]">
          {things.map(({ kind, x, y, width, height, ...thing }, key) => {
            if (kind === "text")
              return (
                <text key={key} x={x} y={y} fontSize={thing.size} fontWeight={weight(thing.bold)} fill={thing.colour} style={{ fontFamily: FONT, fontKerning: "none", letterSpacing: 0, whiteSpace: "pre" }}>
                  {thing.words}
                </text>
              );
            // Only the PDF can be pressed.
            if (kind === "link") return null;
            if (kind === "box") return <rect key={key} x={x} y={y} width={width} height={height} fill={thing.colour} />;
            if (kind === "logo") return <path key={key} d={thing.shape} transform={`translate(${x} ${y}) scale(${thing.scale})`} />;
            return <image key={key} href={kind === "picture" ? blocks.find(({ id }) => id === thing.id)?.src : signature} x={x} y={y} width={width} height={height} />;
          })}
        </svg>
      ))}
    </div>
  );
}
