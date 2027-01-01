import React, { useState } from "react";
import { ChevronRight } from "lucide-react";
import posts, { hero, office, welcome } from "virtual:posts";
import Contact from "../components/Contact.jsx";
import HomeHero from "../components/HomeHero.jsx";
import Layout from "../components/Layout.jsx";
import Latest from "../components/Latest.jsx";
import Reveal, { RevealWords } from "../components/Reveal.jsx";
import RoleRow from "../components/RoleRow.jsx";
import { workExperience } from "../data/experience.js";
import Welcome from "../components/Welcome.jsx";
import { heroSlides } from "../hero.js";
import OfficeBand from "../scene/OfficeBand.jsx";
import { welcomeWanted } from "../welcome.js";

const slides = heroSlides(hero, posts);

export default function Home() {
  // "up" while the welcome screen covers the page, then "leaving".
  const [greeting, setGreeting] = useState(() => (welcomeWanted(welcome) ? "up" : null));
  return (
    <Layout page="overview" overPicture={slides.length > 0 || greeting === "up"}>
      {greeting && <Welcome welcome={welcome} onLeave={() => setGreeting("leaving")} onDone={() => setGreeting(null)} />}
      <main>
        <HomeHero slides={slides} covered={greeting === "up"} />

        {/* WELCOME */}
        <section className="safe-x bg-apple-bg overflow-hidden">
          <div className="max-w-[1680px] mx-auto px-6 sm:px-10 lg:px-16 py-16 sm:py-20 lg:py-24 short:py-12">
            <Reveal
              as="h2"
              className="text-[3.25rem] sm:text-[min(7.9vw,8.75rem)] sm:whitespace-nowrap leading-[1.02] font-semibold tracking-[-0.045em] text-apple-text"
            >
              <RevealWords text="Welcome to my website." />
            </Reveal>

            <Reveal className="mt-10 sm:mt-14 lg:mt-16">
                <p className="reveal-item text-[21px] sm:text-[26px] lg:text-[clamp(1.75rem,2.6vw,2.75rem)] leading-[1.5] sm:leading-[1.45] font-medium tracking-[-0.012em] text-apple-subtext text-pretty">
                  I&apos;m a{" "}
                  <span className="text-apple-text">
                    Workplace Engineer at Capgemini
                  </span>{" "}
                  in EUS UK (End User Services), where I focus on our
                  client&apos;s{" "}
                  <span className="text-apple-text">Microsoft&nbsp;365</span>{" "}
                  implementation, design, and support, with the integration
                  of other platforms.
                </p>

                <div
                  className="reveal-item mt-10 sm:mt-12 lg:mt-14 flex flex-wrap items-center gap-x-8 gap-y-3 text-[17px]"
                  style={{ transitionDelay: "140ms" }}
                >
                  <a
                    href="/about"
                    className="inline-flex items-center px-6 min-h-[48px] text-white bg-apple-button hover:bg-apple-buttonHover rounded-full transition-colors"
                  >
                    Read about me
                  </a>
                  <a
                    href="#experience"
                    className="inline-flex items-center min-h-[48px] text-apple-blue hover:underline underline-offset-4"
                  >
                    See my experience
                    <ChevronRight className="w-4 h-4 ml-0.5" />
                  </a>
                </div>
            </Reveal>
          </div>
        </section>

        <OfficeBand saved={office} />

        <Latest />

        <section id="experience" className="safe-x scroll-mt-11">
          <div className="max-w-[1680px] mx-auto px-4 sm:px-10 lg:px-16 pt-20 sm:pt-32 short:pt-14">
            <Reveal className="mb-9 sm:mb-14 lg:flex lg:items-end lg:justify-between lg:gap-12">
              <h2 className="reveal-item text-[clamp(2.75rem,6vw,6rem)] leading-none font-semibold tracking-[-0.04em]">
                Experience.
              </h2>
              <p style={{ transitionDelay: "120ms" }} className="reveal-item mt-4 lg:mt-0 lg:pb-1 text-[19px] sm:text-[22px] leading-[1.35] font-medium tracking-[-0.01em] text-apple-subtext lg:max-w-[380px]">
                Where I&apos;ve worked, and what I&apos;ve looked after there.
              </p>
            </Reveal>

            <div className="border-b border-apple-border">
              {workExperience.map((exp, idx) => (
                <Reveal key={exp.company}>
                  <RoleRow id={`role-${idx}`} exp={exp} current={idx === 0} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <Contact />
      </main>
    </Layout>
  );
}
