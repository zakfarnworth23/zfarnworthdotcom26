import React, { useEffect, useMemo, useRef, useState } from "react";
import { Redo2, Undo2, X } from "lucide-react";
import { blocksOf, copyOf, isEmpty, wordsOf } from "../letter/blocks.js";
import Editor from "../letter/Editor.jsx";
import { dearTo } from "../letter/greeting.js";
import { cantPrint, HEADS } from "../letter/layout.js";
import LetterPreview from "../letter/LetterPreview.jsx";
import Sent from "../letter/Sent.jsx";
import { forgetSent, keepSent, sentLetters } from "../letter/sent.js";
import { Account, blue, Card, Logo, note, plain, SignIn } from "../letter/Shell.jsx";
import SignatureBox from "../letter/SignatureBox.jsx";
import Tabs from "../letter/Tabs.jsx";
import { fillIn, forgetTemplate, keepTemplate, ownTemplates, STARTS, unfinished } from "../letter/templates.js";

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
const NEW = "letter new";
const DRAFT = fresh ? NEW : `letter ${to.slice(0, 32)}`;
const draft = {
  get: () => {
    try {
      const kept = (fresh ? localStorage : sessionStorage).getItem(DRAFT);
      if (!kept) return null;
      // Older drafts were only words.
      const letter = kept.startsWith("{") ? JSON.parse(kept) : { text: kept };
      return letter.blocks ? letter : { ...letter, blocks: blocksOf(letter.text || "") };
    } catch {
      return null;
    }
  },
  // False if there was no room for it.
  set: (letter) => {
    try {
      const store = fresh ? localStorage : sessionStorage;
      if (letter) store.setItem(DRAFT, JSON.stringify(letter));
      else store.removeItem(DRAFT);
      return true;
    } catch {
      return false;
    }
  },
};
const HEAD = "letter head";
const usualHead = () => {
  try {
    const kept = localStorage.getItem(HEAD);
    return fresh && HEADS[kept] ? kept : "office";
  } catch {
    return "office";
  }
};

// Saves the PDF as a file. Opened in a tab it couldn't be saved from there, as the
// browser asks for it a second time and it is only ever made, never kept.
async function savePdf(name, letter) {
  const response = await fetch("/api/letter", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...letter, action: "preview" }),
  });
  if (!(response.headers.get("content-type") || "").startsWith("application/pdf")) return response.json();
  const address = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  Object.assign(link, { href: address, download: `Letter to ${name.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim()}.pdf` });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
  return { ok: true };
}
// What the server needs of a letter's blocks.
const toSend = (blocks) => blocks.filter((block) => !isEmpty(block)).map(({ type, text, src }) => ({ type, text, src }));
const isAddress = (email) => /^\S+@\S+\.\S+$/.test(email.trim());

const greet = (name) => `Dear ${dearTo(name)}`.trim();
// Puts the greeting right when the name changes, unless it was written by hand.
// Older drafts have only the first word of the name, such as "Dear The,".
function regreet(blocks, was, name) {
  const at = blocks.findIndex((block) => block.type === "text" && block.text.trim());
  if (at < 0) return blocks;
  const old = [greet(was), `Dear ${was.trim().split(/\s+/)[0]}`.trim()].find((greeting) => blocks[at].text.startsWith(`${greeting},`));
  if (!old || old === greet(name)) return blocks;
  return blocks.map((block, i) => (i === at ? { ...block, text: greet(name) + block.text.slice(old.length) } : block));
}
const blank = (name) => (fresh ? fillIn(STARTS[0].blocks(), greet(name)) : blocksOf(`${greet(name)},\n\nThank you for getting in touch.\n\n\n\nYours sincerely,`));
const field = "w-full min-h-[46px] bg-transparent outline-none text-[17px] lg:text-[16px] placeholder:text-[#86868b]";

const Ask = ({ dialog, title, yes, no, onYes, children }) => (
  <dialog ref={dialog} aria-label={title} className="letter-sure m-auto p-7 w-[420px] max-w-[calc(100vw-2rem)] rounded-3xl bg-apple-card text-apple-text font-sans">
    <form method="dialog" onSubmit={() => onYes()}>
      <h2 className="text-[26px] leading-tight font-semibold tracking-[-0.03em]">{title}</h2>
      <div className="mt-3 text-[17px] leading-[1.45] text-apple-subtext break-words">{children}</div>
      <div className="mt-7 flex gap-3">
        <button type="button" onClick={() => dialog.current.close()} className={`${plain} flex-1 h-[50px] text-[17px]`}>{no}</button>
        <button className={`${blue} flex-1 h-[50px] text-[17px]`}>{yes}</button>
      </div>
    </form>
  </dialog>
);

/** Where Zak writes letters: to anyone, or back to someone who used the contact form. */
export default function Letter() {
  const [person, setPerson] = useState(null);
  const [blocks, setBlocks] = useState([]);
  const [head, setHead] = useState(usualHead);
  const [signature, setSignature] = useState(null);
  const [state, setState] = useState({});
  const [view, setView] = useState("write");
  const [saved, setSaved] = useState("");
  const [past, setPast] = useState(sentLetters);
  const [own, setOwn] = useState(ownTemplates);
  const [wanted, setWanted] = useState(null);
  const [title, setTitle] = useState("");
  const [back, setBack] = useState([]);
  const [forward, setForward] = useState([]);
  const group = useRef("");
  const sure = useRef(null);
  const clearing = useRef(null);
  const replacing = useRef(null);
  const naming = useRef(null);

  useEffect(() => {
    ask("open")
      .then((answer) => {
        if (answer.signIn) return setState({ signIn: true });
        if (!answer.ok) return setState({ closed: answer.error });
        const kept = draft.get();
        const who = fresh && kept ? { ...answer, name: kept.name || "", email: kept.email || "" } : answer;
        setPerson(who);
        if (kept && HEADS[kept.head]) setHead(kept.head);
        setBlocks(!kept ? blank(who.name) : fresh ? regreet(kept.blocks, who.name, who.name) : kept.blocks);
      })
      .catch(() => setState({ closed: "This page couldn't load. Check your connection and refresh." }));
  }, []);

  // Keeps the letter as it is now.
  const keep = (part) => {
    const kept = draft.set({ name: person.name, email: person.email, head, blocks, ...part });
    setSaved(kept ? "Draft saved" : "Too big to save");
    if (state.error) setState({});
  };
  // Changes with the same name undo together, such as typing in one place.
  const edit = (next, name) => {
    if (!name || name !== group.current) {
      setBack((all) => [...all.slice(-80), blocks]);
      setForward([]);
    }
    group.current = name || "";
    setBlocks(next);
    keep({ blocks: next });
  };
  const step = (from, setFrom, setOther) => {
    if (!from.length) return;
    group.current = "";
    setOther((all) => [...all, blocks]);
    setFrom(from.slice(0, -1));
    // The name may have changed since, and the greeting goes with it.
    setBlocks(from.at(-1));
    keep({ blocks: from.at(-1) });
  };
  const undo = () => step(back, setBack, setForward);
  const redo = () => step(forward, setForward, setBack);
  const chooseHead = (next) => {
    setHead(next);
    keep({ head: next });
    try {
      if (fresh) localStorage.setItem(HEAD, next);
    } catch {
      // It just won't be remembered.
    }
  };
  const address = (part) => {
    const who = { ...person, ...part };
    const next = regreet(blocks, person.name, who.name);
    setPerson(who);
    setBlocks(next);
    keep({ name: who.name, email: who.email, blocks: next });
  };
  const again = () => {
    const who = fresh ? { ...person, name: "", email: "" } : person;
    setPerson(who);
    setBlocks(blank(who.name));
    setBack([]);
    setForward([]);
    group.current = "";
    draft.set(null);
    setSaved("");
    setState({});
    setView("write");
  };
  const begin = (template) => {
    edit(fillIn(template.blocks instanceof Function ? template.blocks() : template.blocks, greet(person.name)));
    if (HEADS[template.head] && template.head !== head) setHead(template.head);
  };
  // Puts an old letter in as a new one. From a reply, that opens the page for new ones.
  const use = (old) => {
    const letter = { name: old.name, email: old.email, head: old.head || "office", blocks: old.blocks.map(copyOf) };
    if (!fresh) {
      try {
        localStorage.setItem(NEW, JSON.stringify(letter));
      } catch {
        return;
      }
      window.location.href = "/letter";
      return;
    }
    setPerson({ ...person, name: letter.name, email: letter.email });
    setHead(letter.head);
    edit(letter.blocks);
    keep(letter);
    setView("write");
  };

  const words = useMemo(() => wordsOf(blocks), [blocks]);
  const begun = Boolean(person) && (words.replace(/\s+/g, " ").trim() !== wordsOf(blank(person.name)).replace(/\s+/g, " ").trim() || blocks.some(({ src }) => src) || (fresh && Boolean(person.name || person.email)));
  const reuse = (letter) => {
    let busy = begun;
    if (!fresh) {
      try {
        busy = Boolean(localStorage.getItem(NEW));
      } catch {
        busy = false;
      }
    }
    if (!busy) return use(letter);
    setWanted(letter);
    replacing.current.showModal();
  };
  const saveTemplate = () => {
    const name = title.trim().slice(0, 60);
    if (!name) return;
    try {
      setOwn(keepTemplate({ name, head, blocks, greeting: greet(person.name) }));
      setSaved("Template saved");
    } catch {
      setState({ error: "That template is too big to keep on this device. Try it without the pictures." });
    }
  };

  const gaps = unfinished(words);
  const check = () => {
    const missing = !person.name.trim() ? "Add a name first." : !isAddress(person.email) ? "Add their email address first." : gaps.length ? `Fill in ${gaps[0]} first, or take it out.` : "";
    if (missing) setState({ error: missing });
    else sure.current.showModal();
  };
  const sendLetter = async () => {
    setState({ busy: true });
    try {
      const answer = await ask("send", { blocks: toSend(blocks), head, signature, ...(fresh && { name: person.name, email: person.email }) });
      // The draft is kept, so it is still here after signing in.
      if (answer.signIn) return setState({ signIn: true });
      if (!answer.ok) return setState({ error: answer.error });
      draft.set(null);
      setPast(keepSent({ name: person.name, email: person.email, head, blocks: blocks.filter((block) => !isEmpty(block)), signed: Boolean(signature) }));
      setState({ sent: true });
    } catch {
      setState({ error: "That didn't work. Check your connection and try again." });
    }
  };
  const downloadPdf = async (letter) => {
    if (fresh && !letter.name.trim()) return setState({ error: "Add a name first." });
    setState({ making: true });
    try {
      const answer = await savePdf(letter.name, {
        ...(letter.date || fresh ? { fresh: true, name: letter.name, email: isAddress(letter.email) ? letter.email : "", date: letter.date } : { to }),
        blocks: toSend(letter.blocks),
        head: letter.head,
        signature: letter.signed === false ? null : signature,
      });
      if (answer.signIn) return setState({ signIn: true });
      setState(answer.ok ? {} : { error: answer.error });
    } catch {
      setState({ error: "The PDF couldn't be made. Check your connection and try again." });
    }
  };

  // Undo and redo from the keyboard, as the browser can't follow moved blocks.
  const shortcuts = useRef(null);
  shortcuts.current = { undo, redo };
  useEffect(() => {
    const press = (event) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.key.toLowerCase() !== "z" || event.target.closest("input")) return;
      event.preventDefault();
      shortcuts.current[event.shiftKey ? "redo" : "undo"]();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);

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

  const odd = cantPrint(words);
  const problem = state.error || (odd.length ? `The letter can't print ${odd.slice(0, 5).join(" ")}. Please take ${odd.length > 1 ? "them" : "it"} out.` : "");
  const buttons = (size) => (
    <>
      <button onClick={() => downloadPdf({ ...person, head, blocks })} disabled={state.making || Boolean(odd.length)} className={`${plain} ${size} order-2 lg:order-1 px-5`}>{state.making ? "Making…" : <><span className="hidden xl:inline">Download&nbsp;</span>PDF</>}</button>
      <button onClick={check} disabled={state.busy || Boolean(odd.length)} className={`${blue} ${size} order-1 lg:order-2 flex-1 lg:flex-none px-6`}>{state.busy ? "Sending…" : "Send letter"}</button>
    </>
  );
  const icon = "w-10 h-11 grid place-items-center rounded-full enabled:hover:text-apple-blue disabled:opacity-30";
  const starts = (then) => (
    <>
      <ul className="border-b border-apple-border">
        {[...STARTS, ...own].map((one) => (
          <li key={one.id || one.name} className="flex border-t border-apple-border">
            <button type="button" onClick={() => { begin(one); then(); }} className="flex-1 min-w-0 min-h-[46px] text-left text-[15px] truncate hover:text-apple-blue">{one.name}</button>
            {one.id && <button type="button" onClick={() => setOwn(forgetTemplate(one.id))} aria-label={`Delete the template ${one.name}`} className="flex-none w-11 min-h-[46px] grid place-items-center text-apple-subtext hover:text-[#c5221f]"><X className="w-4 h-4" /></button>}
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => { setTitle(""); naming.current.showModal(); }} className={`${plain} mt-4 w-full h-11 text-[15px]`}>Save this as a template</button>
      <p className="mt-3 text-[13.5px] leading-[1.45] text-apple-subtext">Changed your mind? Undo brings back what you had.</p>
    </>
  );
  const label = "flex-none w-12 text-[13.5px] font-semibold text-[#6e6e73]";
  return (
    <div className="h-[100dvh] flex flex-col bg-apple-card text-apple-text font-sans">
      <header className="safe-x flex-none relative z-10 border-b border-apple-border">
        <div className="h-[60px] lg:h-[68px] px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-5">
            <span className="hidden 2xl:block"><Logo /></span>
            <h1 className="min-w-0 truncate text-[16px] lg:text-[15px] font-semibold lg:font-normal 2xl:pl-5 2xl:border-l 2xl:border-apple-border lg:text-apple-subtext">
              {view === "sent" ? <span className="lg:font-semibold lg:text-apple-text">Letters</span> : fresh && !person.name.trim() ? <span className="lg:font-semibold lg:text-apple-text"><span className="hidden lg:inline">New letter</span><span className="lg:hidden">Letter</span></span> : <><span className="sr-only lg:not-sr-only">Letter to </span><span className="lg:font-semibold lg:text-apple-text">{person.name}</span></>}
            </h1>
          </div>
          <div className="flex-none flex items-center gap-1">
            <Tabs label="Show" options={{ write: "Write", preview: "Preview", sent: "Sent" }} value={view} onChange={setView} />
            {view === "write" && (
              <span className="hidden lg:flex ml-1">
                <button onClick={undo} disabled={!back.length} aria-label="Undo" className={icon}><Undo2 className="w-5 h-5" /></button>
                <button onClick={redo} disabled={!forward.length} aria-label="Redo" className={icon}><Redo2 className="w-5 h-5" /></button>
              </span>
            )}
          </div>
          <div className="flex-none flex items-center gap-3">
            <span role="status" className="hidden xl:block mr-1 text-[14px] text-apple-subtext">{view === "sent" ? "" : saved}</span>
            {view !== "sent" && (
              <div className="hidden lg:flex gap-2.5">
                {begun && <button onClick={() => clearing.current.showModal()} className={`${plain} h-11 px-5 text-[15px]`}>Clear</button>}
                {buttons("h-11 text-[15px]")}
              </div>
            )}
            <Account here="Letters" user={person.user} onSignOut={() => ask("leave").finally(() => setState({ signIn: true }))} />
          </div>
        </div>
        {problem && view !== "sent" && <p role="alert" className="px-4 lg:px-6 py-3 text-[15px] font-medium bg-[#fdecea] text-[#8a1c12]">{problem}</p>}
      </header>

      {/* Stays on the page behind the others, so that nothing in it is lost. */}
      <div className={view === "write" ? "contents" : "hidden"}>
        <Editor
          blocks={blocks}
          head={head}
          onHead={chooseHead}
          onChange={edit}
          onUndo={back.length ? undo : undefined}
          starts={starts}
          address={
            fresh ? (
              <div className="divide-y divide-[#d2d2d7] border-b border-[#d2d2d7]">
                <label className="flex items-center"><span className={label}>To</span><input value={person.name} onChange={(event) => address({ name: event.target.value })} maxLength={100} autoComplete="off" autoCapitalize="words" placeholder="Their name" className={`${field} font-semibold`} /></label>
                <label className="flex items-center"><span className={label}>Email</span><input type="email" inputMode="email" value={person.email} onChange={(event) => address({ email: event.target.value })} maxLength={254} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Not needed if you only want the PDF" className={field} /></label>
              </div>
            ) : (
              <p className="text-[16px] break-words"><span className="font-semibold">{person.name}</span><span className="block text-[14px] text-[#6e6e73]">{person.email}</span></p>
            )
          }
          signing={<div className="theme-light text-[#1d1d1f]"><SignatureBox onChange={setSignature} /></div>}
        >
          {begun && <button onClick={() => clearing.current.showModal()} className="lg:hidden mt-3 min-h-[44px] text-[16px] font-medium text-[#c5221f]">Clear this letter</button>}
        </Editor>
      </div>
      {view === "preview" && (
        <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-[#e9e9ee] dark:bg-black">
          <div className="letter-sheets mx-auto px-4 lg:px-6 py-6 lg:py-9"><LetterPreview person={person} blocks={blocks} head={head} signature={signature} /></div>
        </main>
      )}
      {view === "sent" && <Sent letters={past} signature={signature} onPdf={downloadPdf} making={state.making} problem={state.error} onUse={reuse} onDelete={(id) => setPast(forgetSent(id))} />}

      {view !== "sent" && (
        <footer className="safe-x lg:hidden flex-none border-t border-apple-border">
          <div className="flex gap-2.5 px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))]">{buttons("h-[50px] text-[17px]")}</div>
        </footer>
      )}

      <Ask dialog={sure} title="Send this letter?" yes="Send" no="Not yet" onYes={sendLetter}>
        It goes to {person.name} at <span className="text-apple-text">{person.email}</span>, as a PDF on your {HEADS[head].name.toLowerCase()} letterhead{signature ? ", with your signature" : ", without a signature"}.
      </Ask>
      <Ask dialog={clearing} title="Clear this letter?" yes="Clear it" no="Keep it" onYes={again}>It hasn&apos;t been sent, and it can&apos;t be brought back.{signature ? " Your signature stays." : ""}</Ask>
      <Ask dialog={replacing} title="Replace your draft?" yes="Replace it" no="Keep my draft" onYes={() => use(wanted)}>You have a letter you haven&apos;t sent yet. Using this one again takes its place.</Ask>
      <Ask dialog={naming} title="Save as a template" yes="Save" no="Cancel" onYes={saveTemplate}>
        Kept on this device, without the name or your signature.
        <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={60} aria-label="Name of the template" placeholder="Such as Gallery visit" className="mt-4 w-full h-[50px] px-4 rounded-xl text-[17px] text-apple-text bg-apple-bg border border-apple-border outline-none focus:border-apple-blue" />
      </Ask>
    </div>
  );
}
