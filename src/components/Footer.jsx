import React from "react";
import { ArrowUp } from "lucide-react";
import { contacts } from "../data/contacts.js";
import { news, newsHref, projects } from "../data/posts.js";
import { scrollToTop } from "../smooth.js";

const columns = [
  {
    name: "Explore",
    links: [
      { name: "About", href: "/about" },
      { name: "Office of Zak Farnworth", href: "/office-of-zak-farnworth" },
      { name: "Experience", href: "/#experience" },
      // Only while there is something to see, like the menu.
      ...(projects.length ? [{ name: "Projects", href: "/projects" }] : []),
      ...(news.length ? [{ name: "News", href: newsHref }] : []),
    ],
  },
  { name: "Connect", links: contacts },
  {
    name: "This site",
    links: [
      // Set in vite.config.js.
      ...(__NEWSLETTER__ ? [{ name: "Newsletter", href: "/newsletter" }] : []),
      { name: "Privacy", href: "/privacy" },
      { name: "Cookies", href: "/cookies" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="safe-x bg-black text-[#f5f5f7] border-t border-[#2c2c2e]">
      <div className="max-w-[1680px] mx-auto px-4 sm:px-10 lg:px-16 pt-12 sm:pt-[72px] pb-7">
        <div className="flex items-center justify-between gap-5 sm:gap-10">
          <p className="text-[clamp(0.75rem,3.9vw,1.125rem)] sm:text-[clamp(1.25rem,3.3vw,3.25rem)] leading-[1.15] font-medium tracking-[-0.01em] sm:tracking-[-0.03em]">
            The Official Portfolio of Zak Farnworth.
          </p>
          <button onClick={scrollToTop} className="group flex-none flex items-center gap-4 text-[15px] font-medium">
            <span className="hidden sm:inline group-hover:underline underline-offset-4">Back to top</span>
            <span className="w-12 h-12 sm:w-[52px] sm:h-[52px] grid place-items-center border border-white/45 group-hover:bg-white group-hover:text-black transition-colors">
              <ArrowUp aria-hidden="true" strokeWidth={1.4} className="w-6 h-6" />
              <span className="sr-only sm:hidden">Back to top</span>
            </span>
          </button>
        </div>

        <nav aria-label="Footer" className="mt-10 sm:mt-14 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-9">
          {columns.map(({ name, links }) => (
            <div key={name}>
              <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#a1a1a6]">{name}</h2>
              <ul className="mt-2.5 text-base">
                {links.map((link) => (
                  <li key={link.name}>
                    <a href={link.href} {...(link.href.startsWith("http") && { target: "_blank", rel: "noreferrer" })} className="inline-flex items-center min-h-[40px] sm:min-h-[34px] hover:underline underline-offset-4">
                      {link.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <p className="mt-10 sm:mt-16 pt-6 border-t border-[#424245] text-sm text-[#a1a1a6]">
          © {new Date().getFullYear()} Zak Farnworth. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
