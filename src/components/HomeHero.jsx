import React from "react";
import { ChevronDown } from "lucide-react";
import FeaturedHero from "./FeaturedHero.jsx";

/** The top of the home page: featured posts if there are any, else the name. */
export default function HomeHero({ slides = [], ...rest }) {
  if (slides.length) return <FeaturedHero slides={slides} {...rest} />;
  return (
    <section className="safe-x bg-black text-white text-center">
      <div className="px-5 py-20 sm:py-28 short:py-12">
      <h1 className="text-[13.2vw] sm:text-[clamp(3.25rem,11.5vw,13rem)] leading-[0.95] font-semibold tracking-[-0.045em] whitespace-nowrap">
        Zak Farnworth
      </h1>

      <a
        href="#experience"
        className="group mt-7 sm:mt-10 inline-flex items-center gap-1.5 text-2xl sm:text-[32px] leading-tight font-medium tracking-tight text-[#2997ff] hover:underline underline-offset-4"
      >
        Workplace Engineer
        <ChevronDown className="w-6 h-6 sm:w-7 sm:h-7 motion-safe:group-hover:translate-y-0.5 transition-transform" />
      </a>

      <p className="mt-4 text-lg sm:text-[21px] leading-snug text-[#a1a1a6] max-w-[620px] mx-auto text-balance">
        Experienced individual, primarily having been in Education, but now in the Enterprise world of Technology.
      </p>
      </div>
    </section>
  );
}
