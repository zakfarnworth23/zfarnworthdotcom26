import React from "react";

export default function Footer() {
  return (
    <footer className="safe-x bg-apple-bg border-t border-apple-border text-[11px] text-apple-subtext py-8">
      <div className="max-w-[1024px] mx-auto px-4 space-y-3">
        <p className="leading-relaxed">
          The Official Portfolio of Zak Farnworth. Designed with inspiration from Apple&apos;s executive profiles
          and developer portals.
        </p>

        <div className="border-t border-apple-border pt-4 flex flex-col sm:flex-row justify-between items-center gap-2">
          <div>
            Copyright © {new Date().getFullYear()} Zak Farnworth. All
            rights reserved.
          </div>

          <div className="flex space-x-4 text-apple-subtext">
            <a
              href="mailto:mailer@farnworth.org.uk"
              className="hover:underline py-3 -my-3"
            >
              Email
            </a>

            <span className="text-apple-border">|</span>

            <a
              href="https://linkedin.com/in/zakfarnworth"
              target="_blank"
              rel="noreferrer"
              className="hover:underline py-3 -my-3"
            >
              LinkedIn
            </a>

            <span className="text-apple-border">|</span>

            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="hover:underline py-3 -my-3"
            >
              GitHub
            </a>

            <span className="text-apple-border">|</span>

            <a href="/cookies" className="hover:underline py-3 -my-3">
              Cookies
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
