import React, { useRef, useState } from "react";
import { startCheck } from "../turnstile.js";

const askForPass = () => fetch("/api/newsletter").then((response) => response.json());

const box = "w-full min-w-0 h-[56px] px-5 text-[17px] text-white bg-white/10 border border-white/45 placeholder:text-white/65 focus:border-white focus:bg-white/15 outline-none transition-colors";

/** The box for joining the newsletter (api/newsletter.js), for a dark background. */
export default function SignUp() {
  const [state, setState] = useState({});
  const pass = useRef(null);
  const checkBox = useRef(null);
  const check = useRef(null);
  // Cloudflare's check only loads once someone starts to fill this in.
  const open = () => {
    pass.current ||= askForPass().catch(() => ({}));
    check.current ||= pass.current.then(({ siteKey }) => siteKey && startCheck(checkBox.current, siteKey, "newsletter")).catch(() => null);
  };

  const submit = async (event) => {
    event.preventDefault();
    const form = event.target;
    setState({ busy: true });
    open();
    try {
      const { pass: noted = "", ready } = await pass.current;
      const checker = await check.current;
      const result = ready && checker ? await checker.result() : "";
      if (ready && !result) throw new Error("no check");
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), pass: noted, check: result }),
      });
      const { ok, error } = await response.json();
      if (ok) return setState({ sent: form.elements.email.value });
      setState({ error });
    } catch (problem) {
      setState({
        error:
          problem.message === "no check"
            ? "The check that you're not a robot didn't finish. Please try again."
            : "That didn't work. Check your connection and try again.",
      });
    }
    // Each check, and each pass, works once.
    check.current?.then((checker) => checker?.reset());
    pass.current = askForPass().catch(() => ({}));
  };

  if (state.sent) {
    return (
      <div role="status">
        <p className="text-[26px] sm:text-[30px] leading-tight font-semibold tracking-[-0.03em]">One more step.</p>
        <p className="mt-3 text-[18px] leading-[1.5] text-[#dbe6fb]">
          I&apos;ve sent an email to <span className="break-all">{state.sent}</span>. Press the button in it to confirm. If it isn&apos;t there in a few minutes, check your junk folder.
        </p>
      </div>
    );
  }
  return (
    <form onSubmit={submit} onFocus={open} className="relative">
      <div className="grid sm:grid-cols-[2fr_3fr] gap-3">
        <input name="name" aria-label="Your first name, if you like" placeholder="First name (optional)" autoComplete="given-name" maxLength={30} className={box} />
        <input name="email" type="email" aria-label="Your email address" placeholder="Your email address" autoComplete="email" required maxLength={254} className={box} />
        <button disabled={state.busy} className="sm:justify-self-start sm:mt-1 px-8 h-[56px] rounded-full text-[17px] font-medium bg-white text-[#0a3d8f] hover:bg-[#dbe6fb] disabled:opacity-60 transition-colors">
          {state.busy ? "Sending…" : "Subscribe"}
        </button>
      </div>
      {/* Hidden from people; only automatic form fillers find it. */}
      <div aria-hidden="true" className="absolute w-px h-px overflow-hidden opacity-0 pointer-events-none">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div ref={checkBox} className="mt-4 empty:hidden" />
      <p role="status" className="mt-4 text-[15px] leading-[1.5] text-[#dbe6fb]">
        {state.error ? (
          <strong className="font-semibold text-white">{state.error}</strong>
        ) : (
          <>I&apos;ll only use your details to send this newsletter. Unsubscribe in one click, at any time. <a href="/privacy" className="underline underline-offset-4">Privacy</a></>
        )}
      </p>
    </form>
  );
}

/** The blue band that invites people to join. Nothing while it is switched off. */
export const NewsletterBand = () =>
  __NEWSLETTER__ ? (
    <section className="safe-x text-white bg-gradient-to-t from-[#052250] to-[#0a3d8f] to-80%">
      <div className="max-w-[1680px] mx-auto px-4 sm:px-10 lg:px-16 py-14 sm:py-20 lg:grid lg:grid-cols-2 lg:gap-16 lg:items-center">
        <div>
          <h2 className="text-[clamp(3rem,5.6vw,6rem)] leading-none font-semibold tracking-[-0.045em]">Keep in touch.</h2>
          <p className="mt-4 sm:mt-6 text-[19px] sm:text-[22px] leading-[1.45] text-[#dbe6fb]">My latest projects and news by email, once a month at most.</p>
        </div>
        <div className="mt-8 lg:mt-0"><SignUp /></div>
      </div>
    </section>
  ) : null;
