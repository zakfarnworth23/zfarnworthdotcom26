import React, { useEffect, useRef, useState } from "react";
import LetterPreview from "../letter/LetterPreview.jsx";
import SignatureBox from "../letter/SignatureBox.jsx";
import { Account, blue, Card, Logo, note, plain, SignIn } from "../letter/Shell.jsx";
import Sent from "../letter/Sent.jsx";
import { forgetSent, keepSent, sentLetters } from "../letter/sent.js";
import Tabs from "../letter/Tabs.jsx";
import { dearTo } from "../letter/greeting.js";
import { cantPrint } from "../letter/layout.js";

// Who it is for, in the link from a contact form email. Without one it is a new
// letter, to anyone.
const to = new URLSearchParams(window.location.search).get("to") || "";
const fresh = !to;

async function ask(action, extra) {
  const response = await fetch("/api/letter", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...(fresh ? { fresh } : { to }), action, ...extra }),
  });
  return response.json();
}

// A reply is kept until the tab is closed, in case the page is refreshed half way
// through. A new letter is kept on this device until it is sent.
const DRAFT = fresh ? "letter new" : `letter ${to.slice(0, 32)}`;
const draft = {
  get: () => {
    try {
      const kept = (fresh ? localStorage : sessionStorage).getItem(DRAFT);
      return kept && (fresh ? JSON.parse(kept) : { text: kept });
    } catch {
      return null;
    }
  },
  set: (letter) => {
    try {
      const store = fresh ? localStorage : sessionStorage;
      if (letter) store.setItem(DRAFT, fresh ? JSON.stringify(letter) : letter.text);
      else store.removeItem(DRAFT);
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

const greet = (name) => `Dear ${dearTo(name)}`.trim();
// Puts the greeting right when the name changes, unless it was written by hand.
// Older drafts have only the first word of the name, such as "Dear The,".
function regreet(text, was, name) {
  const first = was.trim().split(/\s+/)[0];
  const old = [greet(was), `Dear ${first}`.trim()].find((greeting) => text.startsWith(`${greeting},`));
  return old ? `${greet(name)}${text.slice(old.length)}` : text;
}
const blank = (name) => `${greet(name)},\n\n${fresh ? "" : "Thank you for getting in touch."}\n\n\n\nYours sincerely,`;
const field = "w-full min-h-[48px] bg-transparent outline-none text-[16px] placeholder:text-apple-subtext/70";

const Ask = ({ dialog, title, yes, no, onYes, children }) => (
  <dialog ref={dialog} aria-label={title} className="letter-sure m-auto p-7 w-[420px] max-w-[calc(100vw-2rem)] rounded-3xl bg-apple-card text-apple-text font-sans">
    <h2 className="text-[26px] leading-tight font-semibold tracking-[-0.03em]">{title}</h2>
    <p className="mt-3 text-[17px] leading-[1.45] text-apple-subtext">{children}</p>
    <div className="mt-7 flex gap-3">
      <button onClick={() => dialog.current.close()} autoFocus className={`${plain} flex-1 h-[50px] text-[17px]`}>{no}</button>
      <button onClick={() => { dialog.current.close(); onYes(); }} className={`${blue} flex-1 h-[50px] text-[17px]`}>{yes}</button>
    </div>
  </dialog>
);

/** Where Zak writes letters: to anyone, or back to someone who used the contact form. */
export default function Letter() {
  const [person, setPerson] = useState(null);
  const [text, setText] = useState("");
  const [signature, setSignature] = useState(null);
  const [state, setState] = useState({});
  const [view, setView] = useState("write");
  const [saved, setSaved] = useState(false);
  const words = useRef(null);
  const sure = useRef(null);
  const clearing = useRef(null);
  const replacing = useRef(null);
  const [past, setPast] = useState(sentLetters);
  const [wanted, setWanted] = useState(null);

  useEffect(() => {
    ask("open")
      .then((answer) => {
        if (answer.signIn) return setState({ signIn: true });
        if (!answer.ok) return setState({ closed: answer.error });
        setPerson(answer);
        const kept = draft.get();
        if (fresh && kept) setPerson({ ...answer, name: kept.name || "", email: kept.email || "" });
        setText(!kept?.text ? blank(answer.name) : fresh ? regreet(kept.text, kept.name || "", kept.name || "") : kept.text);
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

  const keep = (who, next) => {
    draft.set({ name: who.name, email: who.email, text: next });
    setSaved(true);
    if (state.error) setState({});
  };
  const type = (next) => {
    setText(next);
    keep(person, next);
  };
  const address = (part) => {
    const who = { ...person, ...part };
    // "Dear …" follows the name, until it is written some other way.
    const next = regreet(text, person.name, who.name);
    setPerson(who);
    setText(next);
    keep(who, next);
  };
  const again = () => {
    const who = fresh ? { ...person, name: "", email: "" } : person;
    setPerson(who);
    setText(blank(who.name));
    draft.set(null);
    setSaved(false);
    setState({});
    setView("write");
  };
  const begun = Boolean(person) && (text.trim() !== blank(person.name).trim() || (fresh && Boolean(person.name || person.email)));
  // Puts an old letter in as a new one. From a reply, that opens the page for new ones.
  const use = ({ name, email, text: words }) => {
    if (!fresh) {
      try {
        localStorage.setItem("letter new", JSON.stringify({ name, email, text: words }));
      } catch {
        return;
      }
      window.location.href = "/letter";
      return;
    }
    const who = { ...person, name, email };
    setPerson(who);
    setText(words);
    keep(who, words);
    setView("write");
  };
  const busyElsewhere = () => {
    if (fresh) return begun;
    try {
      return Boolean(localStorage.getItem("letter new"));
    } catch {
      return false;
    }
  };
  const reuse = (letter) => {
    if (!busyElsewhere()) return use(letter);
    setWanted(letter);
    replacing.current.showModal();
  };
  // The server checks it properly.
  const missing = !person?.name.trim() ? "Add a name first" : !/^\S+@\S+\.\S+$/.test(person.email.trim()) ? "Add their email address first" : "";
  const check = () => (missing ? setState({ error: `${missing}.` }) : sure.current.showModal());

  const sendLetter = async () => {
    sure.current.close();
    setState({ busy: true });
    try {
      const answer = await ask("send", { text, signature, ...(fresh && { name: person.name, email: person.email }) });
      // The draft is kept, so it is still here after signing in.
      if (answer.signIn) return setState({ signIn: true });
      if (!answer.ok) return setState({ error: answer.error });
      draft.set(null);
      setPast(keepSent({ name: person.name, email: person.email, text, signed: Boolean(signature) }));
      setState({ sent: true });
    } catch {
      setState({ error: "That didn't work. Check your connection and try again." });
    }
  };

  if (state.signIn) {
    return (
      <SignIn title="Letters." href={fresh ? "/api/signin?page=letters" : `/api/signin?to=${encodeURIComponent(to)}`}>Sign in to write a letter. Only Zak&apos;s account can.</SignIn>
    );
  }
  if (state.sent) {
    return (
      <Card title="On its way.">
        <p role="status" className={note}>Your letter to {person.name} has been sent. There&apos;s a copy in your Sent Items, and on this device under Sent.</p>
        <button onClick={again} className={`${plain} mt-8 px-7 min-h-[52px] text-[17px]`}>Write another</button>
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
      {begun && <button onClick={() => clearing.current.showModal()} className={`${plain} ${size} hidden lg:inline-flex px-5`}>Clear</button>}
      <button onClick={() => (fresh && !person.name.trim() ? setState({ error: "Add a name first." }) : showPdf({ ...(fresh ? { fresh: "yes", name: person.name, email: /^\S+@\S+\.\S+$/.test(person.email.trim()) ? person.email : "" } : { to }), text, signature }))} disabled={Boolean(odd.length)} className={`${plain} ${size} order-2 lg:order-1 px-5`}><span className="hidden lg:inline">Open&nbsp;</span>PDF</button>
      <button onClick={check} disabled={state.busy || Boolean(odd.length)} className={`${blue} ${size} order-1 lg:order-2 flex-1 lg:flex-none px-6`}>{state.busy ? "Sending…" : "Send letter"}</button>
    </>
  );
  return (
    <div className="h-[100dvh] flex flex-col bg-apple-card text-apple-text font-sans">
      <header className="safe-x flex-none relative z-10 border-b border-apple-border">
        <div className="h-[60px] lg:h-[68px] px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-5">
            <span className="hidden lg:block"><Logo /></span>
            <h1 className="min-w-0 truncate text-[16px] lg:text-[15px] font-semibold lg:font-normal lg:pl-5 lg:border-l lg:border-apple-border lg:text-apple-subtext">{view === "sent" ? <span className="lg:font-semibold lg:text-apple-text">Letters</span> : fresh && !person.name.trim() ? <span className="lg:font-semibold lg:text-apple-text"><span className="hidden lg:inline">New letter</span><span className="lg:hidden">Letter</span></span> : <><span className="sr-only lg:not-sr-only">Letter to </span><span className="lg:font-semibold lg:text-apple-text">{person.name}</span></>}</h1>
          </div>
          <div className="lg:hidden flex-none"><Tabs label="Show" options={{ write: "Write", preview: "Preview", sent: "Sent" }} value={view} onChange={setView} /></div>
          <div className="flex-none flex items-center gap-3">
            <span role="status" className="hidden lg:block mr-1 text-[14px] text-apple-subtext">{saved && view !== "sent" ? "Draft saved" : ""}</span>
            <div className="hidden lg:flex gap-3">
              <button onClick={() => setView(view === "sent" ? "write" : "sent")} className={`${plain} h-11 px-5 text-[15px]`}>{view === "sent" ? "Back to writing" : "Sent letters"}</button>
              {view !== "sent" && buttons("h-11 text-[15px]")}
            </div>
            <Account here="Letters" user={person.user} onSignOut={() => ask("leave").finally(() => setState({ signIn: true }))} />
          </div>
        </div>
      </header>

      {view === "sent" && (
        <Sent
          letters={past}
          signature={signature}
          onPdf={(letter) => showPdf({ fresh: "yes", name: letter.name, email: letter.email, text: letter.text, date: letter.date, signature: letter.signed ? signature : "" })}
          onUse={reuse}
          onDelete={(id) => setPast(forgetSent(id))}
        />
      )}
      {/* Stays on the page behind the list, so that nothing in it is lost. */}
      <main className={view === "sent" ? "hidden" : "flex-1 min-h-0 lg:grid lg:grid-cols-2"}>
        <div className={`h-full overflow-y-auto overscroll-contain ${view === "write" ? "" : "hidden lg:block"}`}>
          <div className="min-h-full px-4 sm:px-8 lg:px-11 pt-5 lg:pt-8 pb-6 flex flex-col">
            {fresh ? (
              <div className="border-b border-apple-border divide-y divide-apple-border">
                <label className="flex items-center gap-4"><span className="flex-none w-11 text-[13.5px] font-semibold text-apple-subtext">To</span><input value={person.name} onChange={(event) => address({ name: event.target.value })} maxLength={100} autoComplete="off" autoCapitalize="words" placeholder="Their name" className={field} /></label>
                <label className="flex items-center gap-4"><span className="flex-none w-11 text-[13.5px] font-semibold text-apple-subtext">Email</span><input type="email" inputMode="email" value={person.email} onChange={(event) => address({ email: event.target.value })} maxLength={254} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Not needed if you only want the PDF" className={field} /></label>
              </div>
            ) : (
              <p className="pb-4 border-b border-apple-border text-[15px] sm:text-[16px] break-words"><span className="mr-2.5 text-[13.5px] font-semibold text-apple-subtext">To</span>{person.name} <span className="text-apple-subtext">{person.email}</span></p>
            )}
            <textarea ref={words} aria-label="Your letter" value={text} onChange={(event) => type(event.target.value)} maxLength={12000} spellCheck className="grow shrink-0 min-h-[260px] mt-5 w-full text-[17px] lg:text-[18px] leading-[1.6] bg-transparent outline-none resize-none overflow-hidden" />
            {problem && <p role="alert" className="mt-4 px-4 py-3 rounded-xl text-[15px] font-medium bg-[#fdecea] text-[#8a1c12]">{problem}</p>}
            <div className="mt-6"><SignatureBox onChange={setSignature} /></div>
            {begun && <button onClick={() => clearing.current.showModal()} className="lg:hidden self-start mt-3 min-h-[44px] text-[16px] font-medium text-[#c5221f] dark:text-[#ff6b63]">Clear this letter</button>}
          </div>
        </div>
        <div className={`h-full overflow-y-auto overscroll-contain bg-[#e9e9ee] dark:bg-black ${view === "preview" ? "" : "hidden lg:block"}`}>
          <p className="hidden lg:flex items-center gap-2 px-6 pt-5 text-[13.5px] font-medium text-apple-subtext"><span className="w-2 h-2 rounded-full bg-[#30b158]" />Live preview</p>
          <div className="letter-sheets mx-auto px-4 lg:px-6 pt-6 lg:pt-3 pb-8"><LetterPreview person={person} text={text} signature={signature} /></div>
        </div>
      </main>

      <footer className={`safe-x lg:hidden flex-none border-t border-apple-border ${view === "sent" ? "hidden" : ""}`}>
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
      <Ask dialog={clearing} title="Clear this letter?" yes="Clear it" no="Keep it" onYes={again}>It hasn&apos;t been sent, and it can&apos;t be brought back.{signature ? " Your signature stays." : ""}</Ask>
      <Ask dialog={replacing} title="Replace your draft?" yes="Replace it" no="Keep my draft" onYes={() => use(wanted)}>You have a letter you haven&apos;t sent yet. Using this one again takes its place.</Ask>
    </div>
  );
}
