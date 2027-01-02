import React, { useEffect, useRef, useState } from "react";
import { LOGO } from "./layout.js";

// What the letter and newsletter apps have in common.

export const Logo = () => (
  <svg viewBox={`0 0 ${LOGO.width} ${LOGO.height}`} role="img" aria-label="Office of Zak Farnworth" className="flex-none h-[22px]">
    <rect width={LOGO.bar.width} height={LOGO.height} fill={LOGO.bar.colour} />
    <path d={LOGO.words} fill="currentColor" />
  </svg>
);

const pill = "inline-flex items-center justify-center rounded-full font-medium whitespace-nowrap disabled:opacity-60 transition-colors";
export const blue = `${pill} text-white bg-apple-button hover:bg-apple-buttonHover`;
export const plain = `${pill} border border-apple-border hover:border-apple-text`;

/** Who is signed in, with the way out. */
export function Account({ user, here, onSignOut }) {
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (event) => (event.type === "keydown" ? event.key === "Escape" : !menu.current.contains(event.target)) && setOpen(false);
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [open]);
  const Face = ({ className }) => <span aria-hidden="true" className={`flex-none grid place-items-center rounded-full bg-[#0a3d8f] text-white font-semibold ${className}`}>ZF</span>;
  return (
    <div ref={menu} className="relative flex-none">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Your account" className="w-11 h-11 -mr-1 grid place-items-center">
        <Face className="w-9 h-9 text-[13px]" />
      </button>
      {open && (
        <div className="letter-menu absolute right-0 top-[50px] z-20 w-[300px] max-w-[calc(100vw-2rem)] p-4 rounded-2xl bg-apple-card text-apple-text border border-apple-border shadow-[0_12px_44px_rgb(0_0_0/0.22)]">
          <div className="flex items-center gap-3 pb-4 border-b border-apple-border">
            <Face className="w-11 h-11 text-[15px]" />
            <p className="min-w-0 text-[15px] leading-snug">
              <span className="block font-semibold break-words">{user}</span>
              <span className="text-[13.5px] text-apple-subtext">Signed in with Microsoft</span>
            </p>
          </div>
          <nav aria-label="Your office" className="py-2 border-b border-apple-border">
            {[["/letter", "Letters"], ["/office", "Newsletter"]].map(([href, name]) => (
              <a key={href} href={href} aria-current={name === here ? "page" : undefined} className="flex items-center justify-between px-1 min-h-[44px] text-[16px] font-medium hover:text-apple-blue">
                {name}{name === here && <span className="text-[13.5px] font-normal text-apple-subtext">You&apos;re here</span>}
              </a>
            ))}
          </nav>
          <button onClick={onSignOut} className="mt-2 w-full px-1 min-h-[44px] text-left text-[16px] font-medium hover:text-apple-blue">Sign out</button>
        </div>
      )}
    </div>
  );
}

/** A full page with a few words, for signing in and for when it's done. */
export const Card = ({ title, children }) => (
  <div className="min-h-[100dvh] flex flex-col bg-apple-bg text-apple-text font-sans">
    <header className="flex-none px-5 sm:px-8 h-[68px] flex items-center"><Logo /></header>
    <main className="flex-1 grid place-items-center px-5 pb-[12vh]">
      <div className="w-full max-w-[460px] text-center">
        <h1 className="text-[44px] sm:text-[56px] leading-[1.02] font-semibold tracking-[-0.05em]">{title}</h1>
        {children}
      </div>
    </main>
  </div>
);
export const note = "mt-5 text-[18px] sm:text-[20px] leading-[1.45] text-apple-subtext text-balance";

/** Asks for a Microsoft sign-in. */
export const SignIn = ({ title, href, children }) => (
  <Card title={title}>
    <p role="status" className={note}>{children}</p>
    <a href={href} className={`${blue} mt-8 gap-3 px-7 min-h-[52px] text-[17px]`}>
      <svg aria-hidden="true" viewBox="0 0 21 21" className="w-5 h-5"><path fill="#f25022" d="M0 0h10v10H0z" /><path fill="#7fba00" d="M11 0h10v10H11z" /><path fill="#00a4ef" d="M0 11h10v10H0z" /><path fill="#ffb900" d="M11 11h10v10H11z" /></svg>
      Sign in with Microsoft
    </a>
  </Card>
);
