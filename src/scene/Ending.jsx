import React, { useMemo } from "react";
import Reveal from "../components/Reveal.jsx";

const TOWN = "M0 300H92V244H118V238H150L196 214L242 238H274V244H300V300H150V238H168V150H160V144H232V150H224V238M172 144V104H166V98H226V104H220V144M174 98Q176 66 196 60Q216 66 218 98M192 60V44L196 24L200 44V60M300 300H372L380 60H376V52H414V60H410L418 300H440V196H486V172H522V196H780V300H860Q980 262 1080 206Q1160 168 1240 202Q1360 262 1480 288L1600 300";
const MAST = "M1160 184V30M1160 70L1112 192M1160 70L1208 190";

/** The scene after the credits: Bolton, drawn in a line of light. */
export default function Ending() {
  const windows = useMemo(() => {
    let seed = 7;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return [[446, 206, 322, 82, 62], [98, 252, 40, 38, 5]].flatMap(([x, y, w, h, count]) =>
      Array.from({ length: count }, () => ({ x: Math.round(x + next() * w), y: Math.round(y + next() * h), wait: 2.2 + next() * 1.4 }))
    );
  }, []);
  const light = (wait) => ({ "--wait": `${wait}s` });
  return (
    <Reveal as="section" className="ending safe-x text-white bg-black">
      <div className="max-w-[1680px] mx-auto px-4 sm:px-10 lg:px-16 py-24 sm:py-36">
        <svg role="img" aria-label="The skyline of Bolton, drawn in gold" viewBox="0 5 1600 300" className="block w-full">
          <g fill="none" stroke="#c79a45" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
            <path className="ending-line" pathLength="1" d={TOWN} />
            <path className="ending-line" pathLength="1" d={MAST} />
          </g>
          <circle className="ending-light" style={light(2.1)} cx="196" cy="186" r="14" fill="#ffe0a0" />
          <defs>
            <radialGradient id="mast-glow"><stop offset="0" stopColor="#ff3030" stopOpacity="0.9" /><stop offset="0.35" stopColor="#ff3030" stopOpacity="0.35" /><stop offset="1" stopColor="#ff3030" stopOpacity="0" /></radialGradient>
          </defs>
          <g className="ending-mast">
            {[30, 76, 122].map((y) => <React.Fragment key={y}><circle cx="1160" cy={y} r="22" fill="url(#mast-glow)" /><circle cx="1160" cy={y} r="5.5" fill="#ff3b3b" /></React.Fragment>)}
          </g>
          {windows.map(({ x, y, wait }, at) => <rect key={at} className="ending-light" style={light(wait)} x={x} y={y} width="4.5" height="7" fill="#ffd68a" />)}
        </svg>
        <p className="ending-light mt-12 sm:mt-16 text-center text-[clamp(1.75rem,3.4vw,3.25rem)] font-semibold tracking-[-0.035em]" style={light(3.9)}>So, now you know.</p>
      </div>
    </Reveal>
  );
}
