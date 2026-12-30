import React from "react";
import { ArrowRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { projects } from "../data/posts.js";
import PostCards from "./PostCards.jsx";
import Reveal from "./Reveal.jsx";
import { contacts } from "../data/contacts.js";

const WIDTH = "max-w-[1680px] mx-auto px-4 sm:px-10 lg:px-16";
const label = "text-[13px] sm:text-sm font-medium uppercase tracking-[0.2em]";

const facts = [
  ["Capgemini", "Workplace Engineer, now"],
  ["Microsoft 365", "Day-to-day focus"],
  ["Low-code and automation", "Specialism"],
  ["Two school trusts", "Where it started: Albany and The Quill"],
];

/** The posts chosen on the "About page" in Storyblok that visitors can see. */
export const chosenPosts = (about, posts) =>
  (about?.posts || []).map((chosen) => posts.find(({ id }) => id === chosen)).filter(Boolean).slice(0, 4);

/** The whole About page. `picks` are the posts shown before "Let's talk". */
export default function AboutView({ picks = [], heading }) {
  return (
    <main className="bg-apple-page">
      <section className="safe-x bg-[#fbfbfd] border-b border-apple-border">
        <div className={`${WIDTH} md:grid md:grid-cols-12 md:gap-8 md:items-end`}>
          <div className="md:col-span-8 pt-11 sm:pt-16 md:pb-16 lg:pb-[72px]">
            <p className={`${label} text-apple-subtext`}>About</p>
            <h1 className="mt-4 sm:mt-6 text-[clamp(4rem,9vw,9.5rem)] leading-[0.95] font-semibold tracking-[-0.05em]">
              Zak<br />Farnworth
            </h1>
            <p className="mt-4 sm:mt-6 text-[22px] sm:text-[30px] leading-tight font-semibold tracking-[-0.02em] text-apple-blue">
              Workplace Engineer <span className="font-medium text-apple-subtext">at Capgemini</span>
            </p>
          </div>
          {/* Its white background blends in, which is why this page is always light. */}
          <img
            src="https://downloads.farnworth.org.uk/images/zakfarnworth-official.PNG"
            alt="Zak Farnworth"
            width="506"
            height="493"
            className="md:col-span-4 mt-6 md:mt-0 mx-auto md:mr-0 w-auto h-[230px] sm:h-[280px] lg:h-[320px] max-w-full object-contain object-bottom mix-blend-multiply"
          />
        </div>
      </section>

      <section className="safe-x">
        <Reveal className={`${WIDTH} py-16 sm:py-24 lg:py-28 lg:grid lg:grid-cols-4 lg:gap-8`}>
          <h2 className={`${label} reveal-item text-apple-subtext`}>Profile</h2>
          <div className="lg:col-span-3">
            <p className="reveal-item mt-5 lg:mt-0 text-[28px] sm:text-[clamp(2rem,3.4vw,3.25rem)] leading-[1.18] font-medium tracking-[-0.03em] text-pretty">
              Zak focuses on the support, design, implementation and continuous improvement of Microsoft 365, in medium
              to large environments on a global scale.
            </p>
            <div className="reveal-item mt-7 sm:mt-11 grid md:grid-cols-2 gap-5 md:gap-12 text-lg sm:text-[19px] leading-[1.6] text-apple-subtext" style={{ transitionDelay: "120ms" }}>
              <p>
                He specialises in building low-code solutions and process automations, using Power Automate, Power Apps
                and Azure Automation to streamline enterprise workflows.
              </p>
              <p>
                Before Capgemini, Zak held operational technical roles, including at The Quill C of E Trust, driving ICT
                infrastructure, workflow automation and endpoint service delivery.
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="safe-x bg-apple-bg">
        <Reveal className={`${WIDTH} py-16 sm:py-24 lg:grid lg:grid-cols-4 lg:gap-8`}>
          <h2 className={`${label} reveal-item text-apple-subtext`}>At a glance</h2>
          <div className="reveal-item mt-6 lg:mt-0 lg:col-span-3" style={{ transitionDelay: "120ms" }}>
            <dl className="border-b border-apple-border">
              {facts.map(([fact, about]) => (
                <div key={fact} className="border-t border-apple-border py-5 sm:py-6 sm:flex sm:items-baseline sm:justify-between sm:gap-8">
                  <dt className="text-[26px] sm:text-[clamp(1.75rem,3vw,2.75rem)] leading-[1.1] font-medium tracking-[-0.03em]">{fact}</dt>
                  <dd className="mt-1.5 sm:mt-0 text-base sm:text-[17px] text-apple-subtext sm:text-right">{about}</dd>
                </div>
              ))}
            </dl>
            <a href="/#experience" className="mt-5 inline-flex items-center min-h-[44px] text-lg font-medium text-apple-blue hover:underline underline-offset-4">
              See my experience <ChevronRight className="w-[18px] h-[18px] ml-0.5" />
            </a>
          </div>
        </Reveal>
      </section>

      <section className="safe-x text-white bg-gradient-to-r from-black from-35% to-[#071d45]">
        <Reveal className={`${WIDTH} py-[72px] sm:py-28 lg:grid lg:grid-cols-12 lg:gap-16 lg:items-end`}>
          <div className="reveal-item lg:col-span-7">
            <p className={`${label} text-[#a1a1a6]`}>Outside work</p>
            <h2 className="mt-5 sm:mt-6 text-[clamp(3.25rem,6.6vw,6.75rem)] leading-[0.98] font-semibold tracking-[-0.045em]">The home lab.</h2>
          </div>
          <div className="reveal-item mt-6 lg:mt-0 lg:col-span-5" style={{ transitionDelay: "120ms" }}>
            <p className="max-w-[560px] text-lg sm:text-[21px] leading-[1.5] text-[#c7c7cc]">
              Zak runs his own home lab clusters, to stay hands-on with emerging platforms and techniques in the
              enterprise world.
            </p>
            <ul className="mt-6 sm:mt-7 flex flex-wrap gap-2 text-base">
              {["Proxmox", "TrueNAS", "ZimaOS"].map((name) => (
                <li key={name} className="px-4 py-2 border border-white/35">{name}</li>
              ))}
            </ul>
          </div>
        </Reveal>
      </section>

      {picks.length > 0 && (
        <section className="safe-x">
          <div className={`${WIDTH} py-16 sm:py-24`}>
            <div className="mb-8 sm:mb-12 sm:flex sm:items-end sm:justify-between sm:gap-10">
              <h2 className="text-[clamp(2.5rem,5vw,5rem)] leading-none font-semibold tracking-[-0.04em]">{heading || "Worth a read."}</h2>
              <a href="/news" className="mt-3 sm:mt-0 inline-flex items-center min-h-[44px] text-[17px] sm:text-xl text-apple-blue hover:underline underline-offset-4">
                {projects.length ? "See all news and projects" : "See all news"} <ChevronRight className="w-[18px] h-[18px] ml-0.5" />
              </a>
            </div>
            <PostCards posts={picks} reveal />
          </div>
        </section>
      )}

      <section className="safe-x text-white bg-gradient-to-t from-[#052250] to-[#0a3d8f] to-80%">
        <Reveal className={`${WIDTH} py-16 sm:py-[88px] lg:flex lg:items-end lg:justify-between lg:gap-10`}>
          <h2 className="reveal-item text-[clamp(4rem,8vw,8.25rem)] leading-none font-semibold tracking-[-0.045em]">Let&apos;s talk.</h2>
          <ul className="reveal-item mt-5 lg:mt-0 lg:pb-2 flex flex-wrap gap-x-7 sm:gap-x-10 text-lg sm:text-[21px] font-medium" style={{ transitionDelay: "120ms" }}>
            {contacts.map(({ name, href }) => {
              const away = href.startsWith("http");
              const Arrow = away ? ArrowUpRight : ArrowRight;
              return (
                <li key={name}>
                  <a href={href} {...(away && { target: "_blank", rel: "noreferrer" })} className="inline-flex items-center gap-2 min-h-[48px] hover:underline decoration-1 underline-offset-[6px]">
                    {name} <Arrow aria-hidden="true" strokeWidth={1.5} className="w-5 h-5" />
                  </a>
                </li>
              );
            })}
          </ul>
        </Reveal>
      </section>
    </main>
  );
}
