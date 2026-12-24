import React, { useEffect, useState } from "react";
import {
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Mail,
  Linkedin,
  Github,
} from "lucide-react";

const PHONE_HIGHLIGHTS = 6;

// The current role spans the full width in black; earlier roles sit side by side.
// On phones the longer earlier lists start collapsed.
function RoleTile({ exp, featured }) {
  const [expanded, setExpanded] = useState(false);
  const collapsible = !featured && exp.highlights.length > PHONE_HIGHLIGHTS;

  return (
    <article
      className={`tile-rise rounded-[28px] px-6 py-9 sm:p-12 xl:p-16 ${
        featured ? "xl:col-span-2 bg-black text-white" : "bg-apple-bg text-apple-text"
      }`}
    >
      <p
        className={`text-[15px] sm:text-[17px] font-medium ${
          featured ? "text-[#a1a1a6]" : "text-[#6e6e73]"
        }`}
      >
        <span className="whitespace-nowrap">{exp.period}</span>{" "}
        <span className="whitespace-nowrap">· {exp.status}</span>
      </p>

      <h3
        className={`mt-4 font-semibold text-balance ${
          featured
            ? "text-[clamp(2.75rem,8.4vw,9.25rem)] leading-[1] tracking-[-0.045em]"
            : "text-[clamp(2.25rem,3.9vw,4rem)] leading-[1.05] tracking-[-0.035em]"
        }`}
      >
        {exp.role}
      </h3>

      <div
        className={
          featured
            ? "mt-5 lg:mt-10 lg:grid lg:grid-cols-2 lg:gap-8 lg:items-start"
            : "mt-4"
        }
      >
        <p
          className={`font-semibold tracking-tight leading-tight ${
            featured
              ? "text-2xl sm:text-[32px] text-[#2997ff]"
              : "text-xl sm:text-2xl text-apple-blue"
          }`}
        >
          {exp.company}
        </p>

        <p
          className={`mt-5 text-lg sm:text-[21px] leading-[1.4] text-pretty max-w-[600px] ${
            featured ? "lg:mt-0 text-[#a1a1a6]" : "text-[#6e6e73]"
          }`}
        >
          {exp.description}
        </p>
      </div>

      <ul
        className={`mt-9 sm:mt-16 grid gap-x-5 sm:gap-x-8 ${
          featured ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-1 sm:grid-cols-2"
        }`}
      >
        {exp.highlights.map((item, i) => (
          <li
            key={item}
            className={`border-t py-3.5 sm:py-4 text-base sm:text-[17px] break-words leading-snug ${
              collapsible && !expanded && i >= PHONE_HIGHLIGHTS ? "hidden sm:block" : ""
            } ${
              featured ? "border-white/20 font-medium" : "border-apple-border"
            }`}
          >
            {item}
          </li>
        ))}
      </ul>

      {collapsible && (
        <button
          onClick={() => setExpanded((open) => !open)}
          aria-expanded={expanded}
          aria-label={`${expanded ? "Show fewer" : "Show all"} highlights for ${exp.role}`}
          className="sm:hidden mt-3 w-full min-h-[48px] rounded-full bg-black/[0.06] text-[17px] font-medium text-apple-blue"
        >
          {expanded ? "Show less" : `Show all ${exp.highlights.length}`}
        </button>
      )}
    </article>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "unset";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [mobileMenuOpen]);

  // Unfolding or rotating a phone can switch to the desktop nav while the menu
  // is open; close it so the page doesn't stay scroll-locked.
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const closeMenu = (event) => {
      if (event.matches) setMobileMenuOpen(false);
    };
    desktop.addEventListener("change", closeMenu);
    return () => desktop.removeEventListener("change", closeMenu);
  }, []);

  const navigateTo = (tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    if (activeTab !== "home") {
      setActiveTab("home");
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 150);
    } else {
      document.getElementById(id)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  const workExperience = [
    {
      role: "Workplace Engineer",
      company: "Capgemini",
      period: "August 2026 — Present",
      status: "Full Time",
      description:
        "3rd Line Workplace Engineer supporting client's Microsoft 365 platform, amongst other Enterprise solutions and systems.",
      highlights: [
        "Microsoft 365",
        "Entra",
        "Entra PIM",
        "ServiceNow",
        "Windows Server 2016 - 2022",
        "Global Print Solutions",
        "Exchange Server & Online",
        "Intune - Windows, iOS, and Android",
        "Genetic Security Systems",
        "Power Automate",
        "Power Apps",
        "Azure Automation"
      ],
    },
    {
      role: "Technical Systems Specialist",
      company: "The Quill C of E Trust",
      period: "December 2025 - August 2026",
      status: "Full Time",
      description:
        "My role as Technical Systems Specialist comprised of management in ICT Infrastructure, Helpdesk, and the ICT Technicians.",
      highlights: [
        "Infrastructure design and support",
        "System documentation and workflow streamlining, and automation design/implementation",
        "Microsoft 365",
        "Microsoft Azure - Compute, VPN Gateways, and Networks implementation, and support",
        "Windows Server 2022 - 2025",
        "Google Workspace",
        "Apple School Manager",
        "iOS",
        "Networks - Switching and Firewalls covering Sophos, FortiGate, and Watchguard",
        "Endpoint Management - Setup, and re-development of Intune tenant, new Policies, and implementation of Microsoft Security Baselines",
        "Security - Defender for Endpoint rollout as well as Sophos Endpoint working side-by-side",
        "WiFi - Management of Aruba Central for our Wireless setup",
        "PowerShell",
        "Power Automate",
        "Power Apps",
        "Azure Automation"
      ],
    },
    {
      role: "ICT Technician",
      company: "Albany Learning Trust",
      period: "March - December 2025",
      status: "Full Time",
      description:
        "My role as ICT Technician comprised of working closely with the Network Manager in ICT Infrastructure, Helpdesk, and across multiple schools within our Trust.",
      highlights: [
        "Day to Day Helpdesk Responsibilities 1st & 2nd Line",
        "Windows Server 2022",
        "VMWare ESXI",
        "Many KFC's were enjoyed after a busy summer!",
        "Migration from SIMS.Net to Arbor",
        "Migration from Windows 10 to Windows 11",
        "Management of Active Directory and Microsoft 365 Estate",
        "Management of a very old Samsung OfficeServ VOIP Phone System",
        "Paxton Net2",
        "Watchguard Firewalls - Management and Support of these",
        "Configuration and support of HPE / Aruba Network Switches",
        "Configuration and support of Unifi WiFi Estate",
        "Configuration and support of Ruckus WiFi Estate within a Secondary school environment",
        "System documentation and workflow streamlining, and automation design/implementation"
      ],
    }
  ];

  return (
    <div className="min-h-screen bg-white text-apple-text font-sans">
      {/* NAVIGATION */}
      <nav
        className={`safe-x fixed top-0 left-0 right-0 z-50 h-11 text-xs transition-colors duration-300 ${
          mobileMenuOpen
            ? "bg-white border-b border-gray-200"
            : "bg-black/90 backdrop-blur-md"
        }`}
      >
        <div className="max-w-[1024px] mx-auto h-full px-4 flex items-center justify-between">
          <button
            onClick={() => navigateTo("home")}
            className={`transition-colors font-medium focus:outline-none ${
              mobileMenuOpen ? "text-apple-text" : "text-white hover:text-gray-300"
            }`}
          >
            Zak Farnworth
          </button>

          <div className="hidden md:flex items-center gap-8 text-[#a1a1a6]">
            <button
              onClick={() => navigateTo("home")}
              className={`transition-colors ${
                activeTab === "home" ? "text-white font-medium" : "hover:text-white"
              }`}
            >
              Overview
            </button>

            <button
              onClick={() => navigateTo("about")}
              className={`transition-colors ${
                activeTab === "about" ? "text-white font-medium" : "hover:text-white"
              }`}
            >
              About
            </button>

            <button
              onClick={() => scrollToSection("contact")}
              className="hover:text-white transition-colors"
            >
              Connect
            </button>
          </div>

          <div className="hidden md:flex items-center text-[#a1a1a6]">
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors flex items-center"
            >
              GitHub
              <ExternalLink className="w-3 h-3 ml-1" />
            </a>
          </div>

          <button
            onClick={() => setMobileMenuOpen((open) => !open)}
            className={`md:hidden w-11 h-11 -mr-3 flex items-center justify-center relative z-50 ${
              mobileMenuOpen ? "text-apple-text" : "text-gray-300 hover:text-white"
            }`}
            aria-label="Toggle mobile menu"
            aria-expanded={mobileMenuOpen}
          >
            <span
              className={`absolute block w-4 h-[1.5px] bg-current transition-transform duration-300 ${
                mobileMenuOpen ? "rotate-45" : "-translate-y-1"
              }`}
            />
            <span
              className={`absolute block w-4 h-[1.5px] bg-current transition-transform duration-300 ${
                mobileMenuOpen ? "-rotate-45" : "translate-y-1"
              }`}
            />
          </button>
        </div>

        {/* MOBILE MENU DRAWER */}
        <div
          className={`fixed top-11 left-0 right-0 bottom-0 bg-white z-40 md:hidden overflow-y-auto overscroll-contain safe-x transition-all duration-300 ${
            mobileMenuOpen
              ? "opacity-100 visible"
              : "opacity-0 invisible"
          }`}
        >
          <div className="px-8 py-8 short:py-4 flex flex-col justify-between gap-6 min-h-full">
            <div className="space-y-6 short:space-y-3">
              <button
                onClick={() => navigateTo("home")}
                className="text-2xl font-semibold text-apple-text hover:text-gray-600 block w-full text-left pb-4 short:pb-3 border-b border-gray-100"
              >
                Overview
              </button>

              <button
                onClick={() => navigateTo("about")}
                className="text-2xl font-semibold text-apple-text hover:text-gray-600 block w-full text-left pb-4 short:pb-3 border-b border-gray-100"
              >
                About
              </button>

              <button
                onClick={() => scrollToSection("contact")}
                className="text-2xl font-semibold text-apple-text hover:text-gray-600 block w-full text-left pb-4 short:pb-3 border-b border-gray-100"
              >
                Connect
              </button>
            </div>

            <div className="text-[11px] text-apple-subtext border-t border-gray-100 pt-4">
              Zak Farnworth • A personal website, built with React and Gemini
            </div>
          </div>
        </div>
      </nav>

      {/* SUB HEADER */}
      <div className="pt-11">
        <div className="safe-x bg-apple-darkBg text-xs text-[#a1a1a6] py-2.5">
          <div className="max-w-[1024px] mx-auto px-4 flex justify-between items-center">
            <span className="font-medium text-white">
              The Official Portfolio
            </span>
            <div className="hidden sm:flex items-center gap-4">
              <a
                href="https://linkedin.com/in/zakfarnworth"
                target="_blank"
                rel="noreferrer"
                className="hover:text-white transition-colors flex items-center gap-1"
              >
                LinkedIn
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>

        {/* HOME PAGE */}
        {activeTab === "home" && (
          <main>
            {/* HERO */}
            <section className="safe-x bg-black text-white text-center">
              <div className="px-5 py-20 sm:py-28 short:py-12">
              <h1 className="text-[13.2vw] sm:text-[clamp(3.25rem,11.5vw,13rem)] leading-[0.95] font-semibold tracking-[-0.045em] whitespace-nowrap">
                Zak Farnworth
              </h1>

              <button
                onClick={() => scrollToSection("experience")}
                className="group mt-7 sm:mt-10 inline-flex items-center gap-1.5 text-2xl sm:text-[32px] leading-tight font-medium tracking-tight text-[#2997ff] hover:underline underline-offset-4"
              >
                Workplace Engineer
                <ChevronDown className="w-6 h-6 sm:w-7 sm:h-7 motion-safe:group-hover:translate-y-0.5 transition-transform" />
              </button>

              <p className="mt-4 text-lg sm:text-[21px] leading-snug text-[#a1a1a6] max-w-[620px] mx-auto text-balance">
                Experienced individual, primarily having been in Education, but now in the Enterprise world of Technology.
              </p>
              </div>
            </section>

            {/* WELCOME */}
            <section className="safe-x bg-apple-bg">
              <div className="max-w-[1680px] mx-auto px-6 sm:px-10 lg:px-16 py-20 sm:py-28 lg:py-40 short:py-14">
                <div className="text-[clamp(1.875rem,4.7vw,5rem)] leading-[1.12] font-semibold tracking-[-0.03em] text-[#6e6e73]">
                  <h2 className="text-apple-text">Welcome to my website.</h2>

                  <p className="text-pretty">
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
                </div>

                <div className="mt-9 sm:mt-12 lg:mt-16 flex flex-wrap items-center gap-x-8 gap-y-2 text-[17px]">
                  <button
                    onClick={() => navigateTo("about")}
                    className="px-6 min-h-[48px] text-white bg-apple-blue hover:bg-apple-blueHover rounded-full transition-colors"
                  >
                    Read about me
                  </button>
                  <button
                    onClick={() => scrollToSection("experience")}
                    className="inline-flex items-center min-h-[48px] text-apple-blue hover:underline underline-offset-4"
                  >
                    See my experience
                    <ChevronRight className="w-4 h-4 ml-0.5" />
                  </button>
                </div>
              </div>
            </section>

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

                <p className="mt-5 lg:mt-0 lg:pb-2 text-xl sm:text-2xl leading-snug font-medium tracking-[-0.01em] text-[#6e6e73] lg:max-w-[340px]">
                  Timeline of technical roles and responsibilities.
                </p>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
                {workExperience.map((exp, idx) => (
                  <RoleTile key={exp.company} exp={exp} featured={idx === 0} />
                ))}
              </div>
              </div>
            </section>

            <section id="contact" className="safe-x scroll-mt-11">
              <div className="py-20 px-4 max-w-[980px] mx-auto md:border-t border-gray-200">
              <div className="text-center mb-10 md:mb-12">
                <span className="text-xs font-semibold text-apple-blue uppercase tracking-wider">
                  Get In Touch
                </span>

                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-apple-text mt-1">
                  Connect &amp; Reach Out
                </h2>

                <p className="text-[17px] md:text-sm text-[#6e6e73] md:text-apple-subtext mt-3 md:mt-2 max-w-md mx-auto">
                  Direct channels for professional inquiries, engineering
                  discussions, or networking.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
                <a
                  href="mailto:mailer@farnworth.org.uk"
                  className="group bg-white p-5 md:p-8 rounded-2xl border border-black/[0.08] shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-all flex items-center md:items-stretch md:flex-col justify-between gap-4 md:gap-0"
                  aria-label="Send an email to Zak Farnworth"
                >
                  <div className="flex md:block items-center gap-4 min-w-0">
                    <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-apple-blue md:mb-6 group-hover:scale-110 transition-transform">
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
                  className="group bg-white p-5 md:p-8 rounded-2xl border border-black/[0.08] shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-all flex items-center md:items-stretch md:flex-col justify-between gap-4 md:gap-0"
                  aria-label="Visit Zak Farnworth's LinkedIn Profile"
                >
                  <div className="flex md:block items-center gap-4 min-w-0">
                    <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-apple-blue md:mb-6 group-hover:scale-110 transition-transform">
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
                  className="group bg-white p-5 md:p-8 rounded-2xl border border-black/[0.08] shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-all flex items-center md:items-stretch md:flex-col justify-between gap-4 md:gap-0"
                  aria-label="Visit Zak Farnworth's GitHub Profile"
                >
                  <div className="flex md:block items-center gap-4 min-w-0">
                    <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-apple-blue md:mb-6 group-hover:scale-110 transition-transform">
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
        )}

        {/* ABOUT PAGE */}
        {activeTab === "about" && (
          <main className="bg-white pb-16">
            <section className="safe-x bg-apple-bg">
              <div className="max-w-[980px] mx-auto px-6 pt-5">
                <div className="pb-2">
                  <span className="text-xs sm:text-sm font-semibold text-apple-text">
                    About
                  </span>
                </div>

                <div className="border-t border-apple-border pt-8 sm:pt-10 mb-8 sm:mb-12">
                  <div className="grid grid-cols-1 md:grid-cols-12 md:gap-8 items-end">
                    <div className="md:col-span-6 pb-8 sm:pb-12 md:pb-16">
                      <h1 className="text-4xl sm:text-5xl md:text-[48px] leading-[1.08333] font-semibold tracking-[-0.003em] text-apple-text mb-1 sm:mb-2 antialiased">
                        Zak Farnworth
                      </h1>

                      <p className="text-xl sm:text-2xl md:text-[24px] leading-[1.16667] font-normal tracking-[0.009em] text-[#6e6e73] antialiased">
                        Workplace Engineer
                      </p>
                    </div>

                    <div className="md:col-span-6 flex justify-center md:justify-end items-end">
                      <div className="w-full max-w-[260px] sm:max-w-[300px] md:max-w-[320px] h-[220px] sm:h-[280px] md:h-[300px] flex items-end justify-center overflow-hidden">
                        <img
                          src="https://downloads.farnworth.org.uk/images/21B46300-6FD8-415E-A391-DA99E16B550F_1_201_a.jpeg"
                          alt="Zak Farnworth Portrait"
                          className="block w-auto h-full max-h-[300px] object-contain object-bottom mix-blend-multiply"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="safe-x bg-white pt-2 sm:pt-4">
              <div className="max-w-[980px] mx-auto px-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-14 text-apple-text text-sm sm:text-base leading-relaxed">
                  <div className="space-y-5">
                    <p>
                    Zak Farnworth is Workplace Engineer at Capgemini, where
                    he focuses on the support, design, implementation, and continuous
                    improvement of services and functions within Microsoft 365 in
                    medium to large environments on a global scale.
                    </p>

                    <p>
                      Prior to joining Capgemini, Zak held operational
                      technical roles, including at The Quill C of E Trust,
                      driving ICT Infrastructure, workflow
                      automation, and endpoint service delivery using AD, Entra, Intune, Power Automate, and Azure Automation.
                    </p>
                  </div>

                  <div className="space-y-5">
                    <p>
                      Zak specialises in building low-code solutions and process 
                      automations, leveraging Power Automate, Power Apps, and 
                      Azure Automation to streamline enterprise workflows.
                    </p>

                    <p>
                      He also maintains an active interest in hands-on system
                      engineering, managing home lab cluster architectures
                      powered by Proxmox, TrueNAS, and ZimaOS to stay updated 
                      and aware of emerging platforms and techniques in the 
                      Enterprise world.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </main>
        )}

        {/* FOOTER */}
        <footer className="safe-x bg-apple-bg border-t border-apple-border text-[11px] text-apple-subtext py-8">
          <div className="max-w-[1024px] mx-auto px-4 space-y-3">
            <p className="leading-relaxed">
              Designed with inspiration from Apple&apos;s executive profiles
              and developer portals.
            </p>

            <div className="border-t border-apple-border pt-4 flex flex-col sm:flex-row justify-between items-center gap-2">
              <div>
                Copyright © {new Date().getFullYear()} Zak Farnworth. All
                rights reserved.
              </div>

              <div className="flex space-x-4 text-[#515154]">
                <a
                  href="mailto:mailer@farnworth.org.uk"
                  className="hover:underline py-3 -my-3"
                >
                  Email
                </a>

                <span className="text-gray-300">|</span>

                <a
                  href="https://linkedin.com/in/zakfarnworth"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline py-3 -my-3"
                >
                  LinkedIn
                </a>

                <span className="text-gray-300">|</span>

                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline py-3 -my-3"
                >
                  GitHub
                </a>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
