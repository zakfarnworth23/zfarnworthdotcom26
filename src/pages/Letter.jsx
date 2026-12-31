import React, { useEffect, useRef, useState } from "react";
import LetterPreview from "../letter/LetterPreview.jsx";
import SignatureBox from "../letter/SignatureBox.jsx";
import Tabs from "../letter/Tabs.jsx";
import { cantPrint, LOGO } from "../letter/layout.js";

const to = new URLSearchParams(window.location.search).get("to") || "";

async function ask(action, extra) {
  const response = await fetch("/api/letter", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ to, action, ...extra }),
  });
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

// Opens the PDF in a new tab, straight from the site. See api/letter.js.
function showPdf(fields) {
  const form = document.createElement("form");
  Object.assign(form, { method: "post", action: "/api/letter", target: "_blank", hidden: true });
  Object.entries(fields).forEach(([name, value]) => {
    const field = document.createElement("textarea");
    Object.assign(field, { name, value: value || "" });
    form.append(field);
  });
  document.body.append(form);
  form.submit();
  form.remove();
}

const blank = (name) => `Dear ${name.split(/\s+/)[0]},\n\nThank you for getting in touch.\n\n\n\nYours sincerely,`;

const Logo = () => (
  <svg viewBox={`0 0 ${LOGO.width} ${LOGO.height}`} role="img" aria-label="Office of Zak Farnworth" className="flex-none h-[22px]">
    <rect width={LOGO.bar.width} height={LOGO.height} fill={LOGO.bar.colour} />
    <path d={LOGO.words} fill="currentColor" />
  </svg>
);

const pill = "inline-flex items-center justify-center rounded-full font-medium whitespace-nowrap disabled:opacity-60 transition-colors";
const blue = `${pill} text-white bg-apple-button hover:bg-apple-buttonHover`;
const plain = `${pill} border border-apple-border hover:border-apple-text`;

/** Who is signed in, with the way out. */
function Account({ user, onSignOut }) {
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
          <button onClick={onSignOut} className="mt-2 w-full px-1 min-h-[44px] text-left text-[16px] font-medium hover:text-apple-blue">Sign out</button>
        </div>
      )}
    </div>
  );
}

/** A full page with a few words, for signing in and for when it's done. */
const Card = ({ title, children }) => (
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
const note = "mt-5 text-[18px] sm:text-[20px] leading-[1.45] text-apple-subtext text-balance";

/** Where Zak writes a letter back, from the button in a contact form email. */
export default function Letter() {
  const [person, setPerson] = useState(null);
  const [text, setText] = useState("");
  const [signature, setSignature] = useState(null);
  const [state, setState] = useState({});
  const [view, setView] = useState("write");
  const [saved, setSaved] = useState(false);
  const words = useRef(null);
  const sure = useRef(null);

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

  // The box grows with the letter, so that only the page scrolls.
  useEffect(() => {
    const box = words.current;
    if (!box) return;
    // Measured on its own, as it otherwise stretches to fill the space.
    Object.assign(box.style, { flex: "none", height: "0px", minHeight: "0px" });
    const height = box.scrollHeight;
    Object.assign(box.style, { flex: "", height: `${height}px`, minHeight: "" });
  }, [text, person, view, state]);

  const type = (next) => {
    setText(next);
    draft.set(next);
    setSaved(true);
    if (state.error) setState({});
  };

  const sendLetter = async () => {
    sure.current.close();
    setState({ busy: true });
    try {
      const answer = await ask("send", { text, signature });
      // The draft is kept, so it is still here after signing in.
      if (answer.signIn) return setState({ signIn: true });
      if (!answer.ok) return setState({ error: answer.error });
      draft.set("");
      setState({ sent: true });
    } catch {
      setState({ error: "That didn't work. Check your connection and try again." });
    }
  };

  if (state.signIn) {
    return (
      <Card title="Letters.">
        <p role="status" className={note}>Sign in to write a letter. Only Zak&apos;s account can.</p>
        <a href={`/api/signin?to=${encodeURIComponent(to)}`} className={`${blue} mt-8 gap-3 px-7 min-h-[52px] text-[17px]`}>
          <svg aria-hidden="true" viewBox="0 0 21 21" className="w-5 h-5"><path fill="#f25022" d="M0 0h10v10H0z" /><path fill="#7fba00" d="M11 0h10v10H11z" /><path fill="#00a4ef" d="M0 11h10v10H0z" /><path fill="#ffb900" d="M11 11h10v10H11z" /></svg>
          Sign in with Microsoft
        </a>
      </Card>
    );
  }
  if (state.sent) {
    return (
      <Card title="On its way.">
        <p role="status" className={note}>Your letter to {person.name} has been sent. There&apos;s a copy in your Sent Items.</p>
        <button onClick={() => { setText(blank(person.name)); setState({}); }} className={`${plain} mt-8 px-7 min-h-[52px] text-[17px]`}>Write another</button>
      </Card>
    );
  }
  if (!person) {
    return state.closed ? <Card title="Letters."><p role="status" className={note}>{state.closed}</p></Card> : <div role="status" aria-label="Loading" className="min-h-[100dvh] bg-apple-bg" />;
  }

  const odd = cantPrint(text);
  const problem = state.error || (odd.length ? `The letter can't print ${odd.slice(0, 5).join(" ")}. Please take ${odd.length > 1 ? "them" : "it"} out.` : "");
  const buttons = (size) => (
    <>
      <button onClick={() => showPdf({ to, text, signature })} disabled={Boolean(odd.length)} className={`${plain} ${size} order-2 lg:order-1 px-5`}><span className="hidden lg:inline">Open&nbsp;</span>PDF</button>
      <button onClick={() => sure.current.showModal()} disabled={state.busy || Boolean(odd.length)} className={`${blue} ${size} order-1 lg:order-2 flex-1 lg:flex-none px-6`}>{state.busy ? "Sending…" : "Send letter"}</button>
    </>
  );
  return (
    <div className="h-[100dvh] flex flex-col bg-apple-card text-apple-text font-sans">
      <header className="safe-x flex-none relative z-10 border-b border-apple-border">
        <div className="h-[60px] lg:h-[68px] px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-5">
            <span className="hidden lg:block"><Logo /></span>
            <h1 className="min-w-0 truncate text-[16px] lg:text-[15px] font-semibold lg:font-normal lg:pl-5 lg:border-l lg:border-apple-border lg:text-apple-subtext"><span className="sr-only lg:not-sr-only">Letter to </span><span className="lg:font-semibold lg:text-apple-text">{person.name}</span></h1>
          </div>
          <div className="lg:hidden flex-none"><Tabs label="Show" options={{ write: "Write", preview: "Preview" }} value={view} onChange={setView} /></div>
          <div className="flex-none flex items-center gap-3">
            <span role="status" className="hidden lg:block mr-1 text-[14px] text-apple-subtext">{saved ? "Draft saved" : ""}</span>
            <div className="hidden lg:flex gap-3">{buttons("h-11 text-[15px]")}</div>
            <Account user={person.user} onSignOut={() => ask("leave").finally(() => setState({ signIn: true }))} />
          </div>
        </div>
      </header>

      <main className="flex-1 min-h-0 lg:grid lg:grid-cols-2">
        <div className={`h-full overflow-y-auto overscroll-contain ${view === "write" ? "" : "hidden lg:block"}`}>
          <div className="min-h-full px-4 sm:px-8 lg:px-11 pt-5 lg:pt-8 pb-6 flex flex-col">
            <p className="pb-4 border-b border-apple-border text-[15px] sm:text-[16px] break-words"><span className="mr-2.5 text-[13.5px] font-semibold text-apple-subtext">To</span>{person.name} <span className="text-apple-subtext">{person.email}</span></p>
            <textarea ref={words} aria-label="Your letter" value={text} onChange={(event) => type(event.target.value)} maxLength={12000} spellCheck className="grow shrink-0 min-h-[260px] mt-5 w-full text-[17px] lg:text-[18px] leading-[1.6] bg-transparent outline-none resize-none overflow-hidden" />
            {problem && <p role="alert" className="mt-4 px-4 py-3 rounded-xl text-[15px] font-medium bg-[#fdecea] text-[#8a1c12]">{problem}</p>}
            <div className="mt-6"><SignatureBox onChange={setSignature} /></div>
          </div>
        </div>
        <div className={`h-full overflow-y-auto overscroll-contain bg-[#e9e9ee] dark:bg-black ${view === "preview" ? "" : "hidden lg:block"}`}>
          <p className="hidden lg:flex items-center gap-2 px-6 pt-5 text-[13.5px] font-medium text-apple-subtext"><span className="w-2 h-2 rounded-full bg-[#30b158]" />Live preview</p>
          <div className="letter-sheets mx-auto px-4 lg:px-6 pt-6 lg:pt-3 pb-8"><LetterPreview person={person} text={text} signature={signature} /></div>
        </div>
      </main>

      <footer className="safe-x lg:hidden flex-none border-t border-apple-border">
        <div className="flex gap-2.5 px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))]">{buttons("h-[50px] text-[17px]")}</div>
      </footer>

      <dialog ref={sure} aria-labelledby="sure" className="letter-sure m-auto p-7 w-[420px] max-w-[calc(100vw-2rem)] rounded-3xl bg-apple-card text-apple-text font-sans">
        <h2 id="sure" className="text-[26px] leading-tight font-semibold tracking-[-0.03em]">Send this letter?</h2>
        <p className="mt-3 text-[17px] leading-[1.45] text-apple-subtext break-words">It goes to {person.name} at <span className="text-apple-text">{person.email}</span>, as a PDF{signature ? " with your signature" : ", without a signature"}.</p>
        <div className="mt-7 flex gap-3">
          <button onClick={() => sure.current.close()} className={`${plain} flex-1 h-[50px] text-[17px]`}>Not yet</button>
          <button onClick={sendLetter} autoFocus className={`${blue} flex-1 h-[50px] text-[17px]`}>Send</button>
        </div>
      </dialog>
    </div>
  );
}
