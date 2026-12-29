import React, { useState } from "react";

/** Asks for the password on the preview site, or says what is wrong. */
export default function PreviewLock({ problem }) {
  const [state, setState] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setState("Checking…");
    const password = new FormData(event.target).get("password");
    try {
      const { ok } = await (
        await fetch("/api/content", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password }),
        })
      ).json();
      if (ok) window.location.reload();
      else setState("That's not the right password.");
    } catch {
      setState("Couldn't check it. Please try again.");
    }
  };

  return (
    <main className="min-h-screen grid place-items-center px-6 bg-black text-white font-sans">
      <div className="w-full max-w-[380px]">
        <h1 className="text-[44px] leading-none font-semibold tracking-[-0.04em]">Preview.</h1>
        {typeof problem === "string" ? (
          <p className="mt-5 text-lg leading-[1.45] text-[#c7c7cc]">{problem}</p>
        ) : (
          <form onSubmit={submit}>
            <label htmlFor="password" className="block mt-5 text-lg text-[#c7c7cc]">
              This shows work in progress. Enter the password to continue.
            </label>
            <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus className="mt-5 w-full h-[52px] px-4 text-lg bg-transparent border border-white/50 focus:border-white outline-none" />
            <button className="mt-4 w-full h-[52px] text-[17px] font-medium bg-apple-button hover:bg-apple-buttonHover transition-colors">Continue</button>
            <p role="status" className="mt-4 min-h-[24px] text-[15px] text-[#c7c7cc]">{state}</p>
          </form>
        )}
      </div>
    </main>
  );
}
