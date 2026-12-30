import React, { useRef, useState } from "react";
import { startCheck } from "../turnstile.js";

const box = "mt-2 w-full px-4 text-[17px] text-white bg-white/10 border border-white/45 placeholder:text-white/55 focus:border-white focus:bg-white/15 outline-none transition-colors";
const label = "block text-[15px] font-medium text-[#dbe6fb]";

const askForPass = () => fetch("/api/contact").then((response) => response.json());

/** Sends a message through api/contact.js, which also emails a thank-you. */
export default function ContactForm() {
  const [state, setState] = useState({});
  // A note from the server of when the form was opened. See api/contact.js.
  const pass = useRef(null);
  // Cloudflare's check that this is a person. It only loads once someone starts
  // on the form, and mostly passes without asking them anything.
  const checkBox = useRef(null);
  const check = useRef(null);
  const open = () => {
    pass.current ||= askForPass().catch(() => ({}));
    check.current ||= pass.current.then(({ siteKey }) => siteKey && startCheck(checkBox.current, siteKey)).catch(() => null);
  };

  const submit = async (event) => {
    event.preventDefault();
    const form = event.target;
    setState({ busy: true });
    open();
    try {
      const { pass: note = "", ready } = await pass.current;
      const checker = await check.current;
      // Without a key the server explains what is wrong, so let it answer.
      const result = ready && checker ? await checker.result() : "";
      if (ready && !result) throw new Error("no check");
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), pass: note, check: result }),
      });
      const { ok, error } = await response.json();
      if (ok) return setState({ sent: form.elements.email.value });
      setState({ error });
    } catch (problem) {
      setState({
        error:
          problem.message === "no check"
            ? "The check that you're not a robot didn't finish. Please try again, or email me."
            : "It couldn't be sent. Check your connection and try again.",
      });
    }
    // Each check works once.
    check.current?.then((checker) => checker?.reset());
    // A fresh note for the next try, in case this one was the trouble.
    pass.current = askForPass().catch(() => ({}));
  };

  if (state.sent) {
    return (
      <div role="status" className="border-t border-white/35 pt-8">
        <p className="text-[28px] sm:text-[34px] leading-tight font-semibold tracking-[-0.03em]">Thank you. It&apos;s on its way.</p>
        <p className="mt-4 text-[19px] leading-[1.5] text-[#dbe6fb]">
          I&apos;ve sent a note to <span className="break-all">{state.sent}</span> to confirm. If it isn&apos;t there in a few minutes, check your junk folder.
        </p>
      </div>
    );
  }
  return (
    <form onSubmit={submit} onFocus={open} className="grid gap-5">
      <div className="grid sm:grid-cols-2 gap-5">
        <label className={label}>
          Your name
          <input name="name" autoComplete="name" required maxLength={80} className={`${box} h-[52px]`} />
        </label>
        <label className={label}>
          Your email
          <input name="email" type="email" autoComplete="email" required maxLength={254} className={`${box} h-[52px]`} />
        </label>
      </div>
      <label className={label}>
        Your message
        <textarea name="message" required minLength={10} maxLength={5000} rows={6} className={`${box} py-3.5 leading-[1.5] resize-y min-h-[150px]`} />
      </label>
      {/* Hidden from people; only automatic form fillers find it. */}
      <div aria-hidden="true" className="absolute w-px h-px overflow-hidden opacity-0 pointer-events-none">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div ref={checkBox} className="empty:hidden" />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button disabled={state.busy} className="px-8 min-h-[52px] rounded-full text-[17px] font-medium bg-white text-[#0a3d8f] hover:bg-[#dbe6fb] disabled:opacity-60 transition-colors">
          {state.busy ? "Sending…" : "Send message"}
        </button>
        <p role="status" className="flex-1 min-w-[220px] text-[15px] leading-[1.45] text-[#dbe6fb]">
          {state.error ? <strong className="font-semibold text-white">{state.error}</strong> : <>Your details are only used to reply. <a href="/cookies#contact-form" className="underline underline-offset-4">Read more</a></>}
        </p>
      </div>
    </form>
  );
}
