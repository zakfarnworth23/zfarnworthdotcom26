import React from "react";
import { usePhotoViewer } from "../components/PhotoViewer.jsx";
import { readOffice, useClock, useScene } from "./office.js";
import OfficeScene, { SceneSwitch } from "./OfficeScene.jsx";

/** The way into the Office page, for the home page. */
export default function OfficeBand({ saved }) {
  const { onHome, first, photos } = readOffice(saved);
  const [scene, setScene] = useScene(first);
  const { hour } = useClock();
  const { openAt, viewer } = usePhotoViewer(photos);
  if (!onHome) return null;
  return (
    <section aria-labelledby="office-band" className="safe-x relative h-[min(820px,92svh)] min-h-[600px] lg:h-[clamp(600px,54vw,1040px)] overflow-hidden text-white bg-[#1a0d09]">
      <OfficeScene scene={scene} hour={hour} photos={photos} onPhoto={openAt} />
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none bg-gradient-to-t lg:bg-gradient-to-tr from-[#1a0d09] from-30% to-transparent to-55% lg:from-black/75 lg:from-0% lg:to-[48%]" />
      <div className="relative h-full max-w-[1680px] mx-auto px-4 sm:px-10 lg:px-16 pb-8 lg:pb-14 flex flex-col justify-end pointer-events-none">
        <div className="max-w-[30em] pointer-events-auto">
          <h2 id="office-band" className="text-[clamp(3rem,5.4vw,5.75rem)] leading-[0.98] font-semibold tracking-[-0.045em]">Step into the&nbsp;office.</h2>
          <p className="mt-4 max-w-[21em] text-[18px] sm:text-[20px] leading-[1.45] text-white/85">A home office in Bolton, and the name I put on my projects, films and writing.</p>
          <a href="/office-of-zak-farnworth" className="mt-6 inline-flex items-center px-7 min-h-[52px] rounded-full text-[17px] font-medium text-black bg-white hover:bg-white/85 transition-colors">Come in</a>
        </div>
      </div>
      <SceneSwitch scene={scene} onChange={setScene} className="absolute right-4 top-4 lg:top-auto lg:bottom-9 lg:right-10" />
      {viewer}
    </section>
  );
}
