import React from "react";
import { ExternalLink, ChevronDown, ChevronRight, Mail, Linkedin, Github } from "lucide-react";
import Layout from "../components/Layout.jsx";
import Latest from "../components/Latest.jsx";
import Reveal, { RevealWords } from "../components/Reveal.jsx";
import RoleTile from "../components/RoleTile.jsx";
import { workExperience } from "../data/experience.js";

export default function Home() {
  return (
    <Layout page="overview">
      <main>
        {/* HERO */}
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

        <Latest />

        {/* EXPERIENCE */}
        <section
          id="experience"
          className="safe-x scroll-mt-11"
        >
          <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-4 sm:pt-32 sm:pb-8 short:pt-14">
          <div className="px-2 sm:px-4 lg:px-8 mb-12 sm:mb-16 lg:flex lg:items-end lg:justify-between lg:gap-12">
            <h2 className="text-[clamp(2.75rem,6vw,6rem)] leading-none font-semibold tracking-[-0.04em] text-apple-text">
              Experience &amp; Roles.
            </h2>

            <p className="mt-5 lg:mt-0 lg:pb-2 text-xl sm:text-2xl leading-snug font-medium tracking-[-0.01em] text-apple-subtext lg:max-w-[340px]">
              Timeline of technical roles and responsibilities.
            </p>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
            {workExperience.map((exp, idx) => (
              <RoleTile key={exp.company} id={`role-${idx}`} exp={exp} featured={idx === 0} />
            ))}
          </div>
          </div>
        </section>

        <section id="contact" className="safe-x scroll-mt-11">
          <div className="py-20 px-4 max-w-[980px] mx-auto md:border-t border-apple-border">
          <div className="text-center mb-10 md:mb-12">
            <span className="text-xs font-semibold text-apple-blue uppercase tracking-wider">
              Get In Touch
            </span>

            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-apple-text mt-1">
              Connect &amp; Reach Out
            </h2>

            <p className="text-[17px] md:text-sm text-apple-subtext mt-3 md:mt-2 max-w-md mx-auto">
              Direct channels for professional inquiries, engineering
              discussions, or networking.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
            <a
              href="mailto:mailer@farnworth.org.uk"
              className="group bg-apple-card p-5 md:p-8 rounded-2xl border border-black/[0.08] dark:border-white/10 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-all flex items-center md:items-stretch md:flex-col justify-between gap-4 md:gap-0"
              aria-label="Send an email to Zak Farnworth"
            >
              <div className="flex md:block items-center gap-4 min-w-0">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-apple-blue/10 flex items-center justify-center text-apple-blue md:mb-6 group-hover:scale-110 transition-transform">
                  <Mail className="w-6 h-6" />
                </div>

                <div className="min-w-0">
                <span className="text-[11px] font-semibold text-apple-subtext uppercase tracking-wider block mb-1">
                  Direct Email
                </span>

                <h3 className="text-base font-semibold text-apple-text group-hover:text-apple-blue transition-colors break-words">
                  mailer@farnworth.org.uk
                </h3>
                </div>
              </div>

              <div className="md:mt-8 flex flex-shrink-0 items-center text-xs font-medium text-apple-blue group-hover:translate-x-1 transition-transform">
                <span className="hidden md:inline">Send Email</span>
                <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </a>

            <a
              href="https://linkedin.com/in/zakfarnworth"
              target="_blank"
              rel="noreferrer"
              className="group bg-apple-card p-5 md:p-8 rounded-2xl border border-black/[0.08] dark:border-white/10 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-all flex items-center md:items-stretch md:flex-col justify-between gap-4 md:gap-0"
              aria-label="Visit Zak Farnworth's LinkedIn Profile"
            >
              <div className="flex md:block items-center gap-4 min-w-0">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-apple-blue/10 flex items-center justify-center text-apple-blue md:mb-6 group-hover:scale-110 transition-transform">
                  <Linkedin className="w-6 h-6" />
                </div>

                <div className="min-w-0">
                <span className="text-[11px] font-semibold text-apple-subtext uppercase tracking-wider block mb-1">
                  LinkedIn
                </span>

                <h3 className="text-base font-semibold text-apple-text group-hover:text-apple-blue transition-colors">
                  Professional Network
                </h3>
                </div>
              </div>

              <div className="md:mt-8 flex flex-shrink-0 items-center text-xs font-medium text-apple-blue group-hover:translate-x-1 transition-transform">
                <span className="hidden md:inline">View Profile</span>
                <ExternalLink className="w-3.5 h-3.5 ml-1" />
              </div>
            </a>

            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="group bg-apple-card p-5 md:p-8 rounded-2xl border border-black/[0.08] dark:border-white/10 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-all flex items-center md:items-stretch md:flex-col justify-between gap-4 md:gap-0"
              aria-label="Visit Zak Farnworth's GitHub Profile"
            >
              <div className="flex md:block items-center gap-4 min-w-0">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-apple-blue/10 flex items-center justify-center text-apple-blue md:mb-6 group-hover:scale-110 transition-transform">
                  <Github className="w-6 h-6" />
                </div>

                <div className="min-w-0">
                <span className="text-[11px] font-semibold text-apple-subtext uppercase tracking-wider block mb-1">
                  GitHub
                </span>

                <h3 className="text-base font-semibold text-apple-text group-hover:text-apple-blue transition-colors">
                  Code Repositories
                </h3>
                </div>
              </div>

              <div className="md:mt-8 flex flex-shrink-0 items-center text-xs font-medium text-apple-blue group-hover:translate-x-1 transition-transform">
                <span className="hidden md:inline">Explore Code</span>
                <ExternalLink className="w-3.5 h-3.5 ml-1" />
              </div>
            </a>
          </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
