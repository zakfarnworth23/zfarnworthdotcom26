import React, { useEffect, useRef, useState } from "react";
import Layout from "../components/Layout.jsx";
import SignatureBox from "../components/SignatureBox.jsx";

const to = new URLSearchParams(window.location.search).get("to") || "";

async function ask(action, extra) {
  const response = await fetch("/api/letter", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ to, action, ...extra }),
  });
  if (response.ok && response.headers.get("content-type")?.includes("pdf")) return { ok: true, pdf: await response.blob() };
  return response.json();
}

// Kept until the tab is closed, in case the page is refreshed half way through.
const DRAFT = `letter ${to.slice(0, 32)}`;
const draft = {
  get: () => {
    try {
      return sessionStorage.getItem(DRAFT);
    } catch {
      return null;
    }
  },
  set: (text) => {
    try {
      if (text) sessionStorage.setItem(DRAFT, text);
      else sessionStorage.removeItem(DRAFT);
    } catch {
      // Storage is off.
    }
  },
};

const blank = (name) => `Dear ${name.split(/\s+/)[0]},\n\nThank you for getting in touch.\n\n\n\nYours sincerely,`;

/** Where Zak writes a letter back, from the button in a contact form email. */
export default function Letter() {
  const [person, setPerson] = useState(null);
  const [text, setText] = useState("");
  const [state, setState] = useState({});
  const signature = useRef(null);

  useEffect(() => {
    ask("open")
      .then((answer) => {
        if (answer.signIn) return setState({ signIn: true });
        if (!answer.ok) return setState({ closed: answer.error });
        setPerson(answer);
        setText(draft.get() || blank(answer.name));
      })
      .catch(() => setState({ closed: "This page couldn't load. Check your connection and refresh." }));
  }, []);

  const run = async (action) => {
    if (action === "send" && !window.confirm(`Send this letter to ${person.name} at ${person.email}?`)) return;
    // Opened straight away, as browsers block a tab that opens later.
    const tab = action === "preview" ? window.open("", "_blank") : null;
    setState({ busy: action });
    try {
      const answer = await ask(action, { text, signature: signature.current });
      if (!answer.ok) {
        tab?.close();
        // The draft is kept, so it is still here afterwards.
        if (answer.signIn) return setState({ signIn: true });
        return setState({ error: answer.error });
      }
      if (action === "send") {
        draft.set("");
        return setState({ sent: true });
      }
      const address = URL.createObjectURL(answer.pdf);
      if (tab) tab.location = address;
      else window.location = address;
      setState({});
    } catch {
      tab?.close();
      setState({ error: "That didn't work. Check your connection and try again." });
    }
  };

  const message = state.sent ? `Sent to ${person.name}. There's a copy in your Sent Items.` : state.closed || (!person && "Loading…");
  return (
    <Layout page="letter">
      <main className="safe-x">
        <div className="max-w-[860px] mx-auto px-4 sm:px-10 pt-9 sm:pt-16 pb-20 sm:pb-28 min-h-[70vh]">
          <h1 className="text-[50px] sm:text-[72px] leading-none font-semibold tracking-[-0.05em]">{state.sent ? "On its way." : "Letter."}</h1>
          {state.signIn ? (
            <>
              <p role="status" className="mt-6 max-w-[30em] text-[21px] leading-[1.45] text-apple-subtext">Sign in to write a letter. Only Zak&apos;s account can.</p>
              <a href={`/api/signin?to=${encodeURIComponent(to)}`} className="mt-8 inline-flex items-center gap-3 px-7 min-h-[52px] rounded-full text-[17px] font-medium text-white bg-apple-button hover:bg-apple-buttonHover transition-colors">
                <svg aria-hidden="true" viewBox="0 0 21 21" className="w-5 h-5"><path fill="#f25022" d="M0 0h10v10H0z" /><path fill="#7fba00" d="M11 0h10v10H11z" /><path fill="#00a4ef" d="M0 11h10v10H0z" /><path fill="#ffb900" d="M11 11h10v10H11z" /></svg>
                Sign in with Microsoft
              </a>
            </>
          ) : message ? (
            <p role="status" className="mt-6 text-[21px] leading-[1.45] text-apple-subtext">{message}</p>
          ) : (
            <>
              <p className="mt-4 text-[19px] text-apple-subtext break-words">To {person.name}, {person.email}</p>
              <label className="sr-only" htmlFor="letter">Your letter</label>
              <textarea id="letter" value={text} onChange={(event) => {
                setText(event.target.value);
                draft.set(event.target.value);
              }} maxLength={12000} rows={16} className="mt-7 w-full px-5 py-4 text-[17px] leading-[1.6] bg-apple-bg border border-apple-border focus:border-apple-blue outline-none resize-y" />
              <div className="mt-8"><SignatureBox onChange={(png) => (signature.current = png)} /></div>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button onClick={() => run("send")} disabled={Boolean(state.busy)} className="px-7 min-h-[52px] rounded-full text-[17px] font-medium text-white bg-apple-button hover:bg-apple-buttonHover disabled:opacity-60 transition-colors">
                  {state.busy === "send" ? "Sending…" : "Send letter"}
                </button>
                <button onClick={() => run("preview")} disabled={Boolean(state.busy)} className="px-7 min-h-[52px] rounded-full text-[17px] font-medium border border-apple-border hover:border-apple-text disabled:opacity-60 transition-colors">
                  {state.busy === "preview" ? "Making it…" : "See the PDF"}
                </button>
              </div>
              <p role="alert" className="mt-5 text-[17px] font-medium">{state.error}</p>
              <p className="mt-2 text-[15px] text-apple-subtext">Your name goes under the signature, and today&apos;s date at the top. Signed in as {person.user}.{" "}
                <button onClick={() => ask("leave").finally(() => setState({ signIn: true }))} className="text-apple-blue hover:underline underline-offset-4">Sign out</button>
              </p>
            </>
          )}
        </div>
      </main>
    </Layout>
  );
}
