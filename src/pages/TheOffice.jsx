import React, { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import Layout from "../components/Layout.jsx";
import PostCards from "../components/PostCards.jsx";
import Reveal from "../components/Reveal.jsx";
import WindowLight from "../components/WindowLight.jsx";
import { latest, projects } from "../data/posts.js";

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit" });
function useClock() {
  const [time, setTime] = useState(() => clock.format(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setTime(clock.format(new Date())), 5000);
    return () => clearInterval(timer);
  }, []);
  return time;
}
const wide = "max-w-[1680px] mx-auto px-4 sm:px-10 lg:px-16";

/** Words that light up one by one as they are scrolled past. */
function Lit({ text }) {
  const box = useRef(null);
  useEffect(() => {
    const words = [...box.current.children];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const light = () => {
      frame = 0;
      const { top, height } = box.current.getBoundingClientRect();
      const done = (window.innerHeight * 0.86 - top) / (height + window.innerHeight * 0.3);
      words.forEach((word, at) => (word.style.opacity = Math.max(0.2, Math.min(1, done * words.length - at + 0.2))));
    };
    const scrolled = () => (frame ||= requestAnimationFrame(light));
    light();
    window.addEventListener("scroll", scrolled, { passive: true });
    window.addEventListener("resize", scrolled);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scrolled);
      window.removeEventListener("resize", scrolled);
    };
  }, []);
  return (
    <p ref={box} className="max-w-[21em] text-[clamp(2rem,4.9vw,5.25rem)] leading-[1.1] font-semibold tracking-[-0.04em]">
      {text.split(" ").map((word, at) => <span key={at}>{word} </span>)}
    </p>
  );
}

const makes = [
  ...(projects.length ? [["Projects", "Things I’ve built, and how.", "/projects"]] : []),
  ["News", "Films, updates and the odd announcement.", "/news"],
  ...(__NEWSLETTER__ ? [["Newsletter", "The best of it by email, once a month at most.", "/newsletter"]] : []),
  ["Letters", "Write to me, and one may come back.", "/#contact"],
];

/** What the Office of Zak Farnworth is: one person, working at home. */
export default function TheOffice() {
  const time = useClock();
  const [hours, minutes] = time.split(":").map(Number);
  return (
    <Layout page="the-office" overPicture>
      <main>
        <section className="safe-x relative -mt-11 h-[100svh] min-h-[560px] overflow-hidden text-white bg-black">
          <WindowLight hour={hours + minutes / 60} />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 via-45% to-transparent to-75%" />
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/80 to-transparent" />
          <div className={`relative h-full flex flex-col justify-end pb-9 sm:pb-14 ${wide}`}>
            <h1 className="flex items-stretch gap-[0.16em] text-[clamp(3.1rem,10.4vw,11.5rem)] leading-[0.94] font-semibold tracking-[-0.055em]">
              {/* The blue bar from the logo. */}
              <span aria-hidden="true" className="flex-none w-[0.075em] my-[0.09em] bg-[#2f89c3]" />
              <span><span className="block">Office of</span> <span className="block">Zak Farnworth</span></span>
            </h1>
            <div className="mt-7 sm:mt-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-3 text-[17px] sm:text-[21px] leading-[1.4]">
              <p className="max-w-[24em]">One person, one desk, at home.</p>
              <p className="text-white/80">It&apos;s <time className="tabular-nums text-white">{time}</time> here.<span className="hidden sm:inline"> The light keeps time.</span></p>
            </div>
          </div>
        </section>

        <section className="safe-x text-white bg-black">
          <div className={`py-28 sm:py-48 ${wide}`}>
            <Lit text="It sounds grand. It’s a home office. The Office of Zak Farnworth is simply the name I put on what I make there: projects, films, writing and the odd letter." />
          </div>
        </section>

        <section className="safe-x">
          <div className={`pt-20 sm:pt-32 ${wide}`}>
            <h2 className="text-[clamp(2.75rem,6vw,6rem)] leading-none font-semibold tracking-[-0.045em]">What comes out of it.</h2>
            <Reveal as="ul" className="mt-10 sm:mt-16 border-b border-apple-border">
              {makes.map(([name, words, href], at) => (
                <li key={name} className="reveal-item border-t border-apple-border" style={{ transitionDelay: `${at * 90}ms` }}>
                  <a href={href} className="group relative block overflow-hidden">
                    <span aria-hidden="true" className="absolute inset-0 bg-[#0a3d8f] origin-bottom scale-y-0 group-hover:scale-y-100 group-focus-visible:scale-y-100 transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]" />
                    <span className="relative grid grid-cols-[1fr_auto] lg:grid-cols-[1fr_1fr_auto] items-center gap-x-6 py-6 sm:py-9 transition-[padding,color] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:text-white group-focus-visible:text-white sm:group-hover:px-8 sm:group-focus-visible:px-8">
                      <span className="text-[clamp(2.25rem,5.4vw,5.5rem)] leading-none font-semibold tracking-[-0.045em]">{name}</span>
                      <span className="col-start-1 row-start-2 lg:col-start-2 lg:row-start-1 mt-2.5 lg:mt-0 text-[17px] sm:text-[20px] leading-[1.4] text-apple-subtext group-hover:text-white group-focus-visible:text-white transition-colors duration-500">{words}</span>
                      <ArrowUpRight aria-hidden="true" strokeWidth={1.4} className="row-span-2 lg:row-span-1 col-start-2 lg:col-start-3 row-start-1 w-9 h-9 sm:w-14 sm:h-14 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform duration-500" />
                    </span>
                  </a>
                </li>
              ))}
            </Reveal>
          </div>
        </section>

        {latest.length > 0 && (
          <section className="safe-x">
            <div className={`pt-20 sm:pt-32 ${wide}`}>
              <h2 className="mb-10 sm:mb-14 text-[clamp(2.75rem,6vw,6rem)] leading-none font-semibold tracking-[-0.045em]">Fresh off the desk.</h2>
              <PostCards posts={latest} reveal />
            </div>
          </section>
        )}

        <section className="safe-x mt-20 sm:mt-32 text-white bg-gradient-to-t from-[#052250] to-[#0a3d8f] to-80%">
          <div className={`py-20 sm:py-32 lg:grid lg:grid-cols-2 lg:gap-16 lg:items-end ${wide}`}>
            <h2 className="text-[clamp(2.75rem,6.6vw,7rem)] leading-[0.96] font-semibold tracking-[-0.05em]">No reception.<br />No hold music.</h2>
            <div className="mt-8 lg:mt-0">
              <p className="max-w-[30em] text-[19px] sm:text-[23px] leading-[1.45] text-[#dbe6fb]">It isn&apos;t a company, and there&apos;s no team behind the door. It&apos;s separate from my day job, and everything here is my own work and my own view. If you write, it comes straight to me.</p>
              <a href="/#contact" className="mt-9 inline-flex items-center px-8 min-h-[56px] rounded-full text-[17px] font-medium bg-white text-[#0a3d8f] hover:bg-[#dbe6fb] transition-colors">Write to the office</a>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
