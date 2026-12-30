import React from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import ContactForm from "./ContactForm.jsx";
import Reveal from "./Reveal.jsx";
import { contacts } from "../data/contacts.js";

// Set in vite.config.js.
const hasForm = __CONTACT_FORM__;

/** The closing band on the home page. */
export default function Contact() {
  return (
    <section id="contact" className="safe-x scroll-mt-11 mt-20 sm:mt-32 text-white bg-gradient-to-t from-[#052250] to-[#0a3d8f] to-80%">
      <Reveal className={`max-w-[1680px] mx-auto px-4 sm:px-10 lg:px-16 py-16 sm:py-24 lg:grid lg:grid-cols-12 lg:gap-16 ${hasForm ? "" : "lg:items-end"}`}>
        <div className={`reveal-item ${hasForm ? "lg:col-span-6" : "lg:col-span-7"}`}>
          <h2 className={`${hasForm ? "text-[clamp(4.25rem,7.6vw,8rem)]" : "text-[clamp(4.25rem,9.4vw,10rem)]"} leading-none font-semibold tracking-[-0.045em]`}>Let&apos;s talk.</h2>
          <p className="mt-5 sm:mt-7 max-w-[480px] text-[19px] sm:text-[22px] leading-[1.45] text-[#dbe6fb]">
            For professional enquiries, engineering discussions, or networking.
          </p>
          {hasForm && <Links className="mt-10 sm:mt-14" />}
        </div>
        {hasForm ? (
          <div className="reveal-item relative mt-12 lg:mt-3 lg:col-span-6" style={{ transitionDelay: "120ms" }}><ContactForm /></div>
        ) : (
          <Links className="reveal-item mt-11 lg:mt-0 lg:col-span-5" style={{ transitionDelay: "120ms" }} />
        )}
      </Reveal>
    </section>
  );
}

const Links = ({ className, style }) => (
  <ul className={`border-b border-white/35 ${className}`} style={style}>
    {contacts.map(({ name, text, href }) => {
      const away = href.startsWith("http");
      const Arrow = away ? ArrowUpRight : ArrowRight;
      return (
        <li key={name} className="border-t border-white/35">
          <a href={href} {...(away && { target: "_blank", rel: "noreferrer" })} className="group flex items-center justify-between gap-5 py-5 sm:py-6">
            <span className="min-w-0">
              <span className="block mb-1.5 text-[13px] font-medium uppercase tracking-[0.16em] text-[#b9cdf3]">{name}</span>
              <span className="block text-xl sm:text-[25px] leading-tight font-medium tracking-[-0.015em] break-words group-hover:underline decoration-1 underline-offset-[6px]">{text}</span>
            </span>
            <Arrow aria-hidden="true" strokeWidth={1.4} className="flex-none w-7 h-7 motion-safe:group-hover:translate-x-1 transition-transform" />
          </a>
        </li>
      );
    })}
  </ul>
);
