import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
import { newsletter } from "../../build/email.js";
import { Account, blue, Card, Logo, note, plain, SignIn } from "../letter/Shell.jsx";
import Tabs from "../letter/Tabs.jsx";

const ask = (action, extra) =>
  fetch("/api/office", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...extra }) }).then((response) => response.json());

// Kept in this browser until it has been sent, as sending can be picked up again.
const DRAFT = "newsletter-draft";
const kept = () => {
  try {
    return JSON.parse(localStorage.getItem(DRAFT)) || {};
  } catch {
    return {};
  }
};
const keep = (draft) => {
  try {
    if (draft) localStorage.setItem(DRAFT, JSON.stringify(draft));
    else localStorage.removeItem(DRAFT);
  } catch {
    // Storage is off.
  }
};

const day = (time) => new Date(time).toLocaleDateString("en-GB", { dateStyle: "long" });
const people = (count) => `${count} ${count === 1 ? "person" : "people"}`;
const label = "block text-[13.5px] font-semibold text-apple-subtext";

function download(name, data) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

function Subscribers({ list, onRemove }) {
  const [find, setFind] = useState("");
  const shown = list.filter(({ email }) => email.includes(find.trim().toLowerCase()));
  return (
    <section className="mt-10 pt-7 border-t border-apple-border">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[21px] font-semibold tracking-[-0.02em]">Subscribers</h2>
        <span className="text-[15px] text-apple-subtext">{people(list.length)}</span>
      </div>
      {list.length > 5 && <input value={find} onChange={(event) => setFind(event.target.value)} type="search" aria-label="Find a subscriber" placeholder="Find an address" className="mt-4 w-full h-11 px-4 rounded-full text-[15px] bg-apple-bg border border-apple-border outline-none focus:border-apple-blue" />}
      {!list.length && <p className="mt-3 text-[15px] text-apple-subtext">Nobody yet. People appear here once they have confirmed.</p>}
      <ul className="mt-3 max-h-[320px] overflow-y-auto">
        {shown.map((person) => (
          <li key={person.email} className="py-3 border-t border-apple-border first:border-0 flex items-center justify-between gap-4">
            <span className="min-w-0 text-[15.5px] break-words">{person.email}<span className="block text-[13.5px] text-apple-subtext">Confirmed {day(person.confirmed)}</span></span>
            <span className="flex-none flex gap-4 text-[14.5px] font-medium">
              <button onClick={() => download("newsletter-details.json", { email: person.email, confirmed: person.confirmed, agreedTo: "Zak Farnworth's newsletter: latest projects and news by email, once a month at most.", keptIn: "Microsoft 365 mailbox of contact@farnworth.org.uk" })} aria-label={`Download what is held about ${person.email}`} className="min-h-[44px] text-apple-blue hover:underline underline-offset-4">Copy</button>
              <button onClick={() => onRemove(person.email)} aria-label={`Remove ${person.email}`} className="min-h-[44px] text-[#c5221f] dark:text-[#ff6b63] hover:underline underline-offset-4">Remove</button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Where Zak writes the newsletter and looks after its list. */
export default function Office() {
  const [office, setOffice] = useState(null);
  const [draft, setDraft] = useState(() => ({ heading: "", intro: "", posts: [], ...kept() }));
  const [state, setState] = useState({});
  const [view, setView] = useState("write");
  const sure = useRef(null);
  const intro = useRef(null);
  const sending = useRef(false);

  useEffect(() => {
    ask("open")
      .then((answer) => {
        if (answer.signIn) return setState({ signIn: true });
        if (!answer.ok) return setState({ closed: answer.error });
        setOffice(answer);
        // Posts that have since left the site can't be sent.
        setDraft((now) => ({ ...now, posts: now.posts.filter((url) => answer.posts.some((post) => post.url === url)) }));
      })
      .catch(() => setState({ closed: "This page couldn't load. Check your connection and refresh." }));
  }, []);

  useEffect(() => {
    const box = intro.current;
    if (!box) return;
    box.style.height = "0px";
    box.style.height = `${box.scrollHeight}px`;
  }, [draft.intro, office, view, state]);

  // Closing the page part way through leaves some people waiting.
  useEffect(() => {
    const warn = (event) => sending.current && event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const change = (part) => {
    const next = { ...draft, ...part };
    setDraft(next);
    keep(next);
    if (state.error || state.said) setState({});
  };
  const toggle = (url) => change({ posts: draft.posts.includes(url) ? draft.posts.filter((one) => one !== url) : [...draft.posts, url].slice(0, 9) });

  const preview = useMemo(
    () =>
      office &&
      newsletter({
        heading: draft.heading || "Your heading",
        intro: draft.intro || "Your introduction.",
        posts: draft.posts.map((url) => office.posts.find((post) => post.url === url)).filter(Boolean),
        confirmed: Date.now(),
        leave: "#",
      }).html.replace("<head>", '<head><base target="_blank">'),
    [draft, office]
  );

  if (state.signIn) return <SignIn title="Newsletter." href="/api/signin">Sign in to write the newsletter. Only Zak&apos;s account can.</SignIn>;
  if (!office) {
    return state.closed ? <Card title="Newsletter."><p role="status" className={note}>{state.closed}</p></Card> : <div role="status" aria-label="Loading" className="min-h-[100dvh] bg-apple-bg" />;
  }

  const attempt = async (work) => {
    try {
      const answer = await work();
      if (answer.signIn) setState({ signIn: true });
      else if (!answer.ok) setState({ error: answer.error });
      return answer.ok ? answer : null;
    } catch {
      setState({ error: "That didn't work. Check your connection and try again." });
      return null;
    }
  };
  const test = async () => {
    setState({ busy: "test" });
    if (await attempt(() => ask("test", draft))) setState({ said: `A test is on its way to ${office.user}.` });
  };
  const sendAll = async () => {
    sure.current.close();
    sending.current = true;
    let missed = 0;
    setState({ busy: "send", progress: { done: 0, total: office.people.length } });
    for (;;) {
      const answer = await attempt(() => ask("send", draft));
      if (!answer) break;
      missed += answer.missed;
      setState({ busy: "send", progress: { done: answer.total - answer.left, total: answer.total } });
      if (!answer.left) {
        keep(null);
        setState({ sent: answer.total - missed, missed });
        break;
      }
      // Microsoft sends at most 30 a minute.
      await new Promise((resolve) => setTimeout(resolve, answer.wait * 1000));
    }
    sending.current = false;
  };
  const remove = async (email) => {
    if (!window.confirm(`Remove ${email}? Their details are deleted, and they won't get any more newsletters.`)) return;
    if (await attempt(() => ask("remove", { email }))) setOffice((now) => ({ ...now, people: now.people.filter((person) => person.email !== email) }));
  };

  if (state.sent !== undefined) {
    return (
      <Card title="On its way.">
        <p role="status" className={note}>Your newsletter has gone to {people(state.sent)}.{state.missed ? ` Microsoft wouldn't take ${state.missed} of the addresses.` : ""}</p>
        <button onClick={() => { setDraft({ heading: "", intro: "", posts: [] }); setState({}); }} className={`${plain} mt-8 px-7 min-h-[52px] text-[17px]`}>Write another</button>
      </Card>
    );
  }

  const ready = draft.heading.trim() && draft.intro.trim().length >= 10;
  const count = office.people.length;
  const buttons = (size) => (
    <>
      <button onClick={test} disabled={!ready || Boolean(state.busy)} className={`${plain} ${size} order-2 lg:order-1 px-5`}>{state.busy === "test" ? "Sending…" : <><span className="hidden lg:inline">Send me a&nbsp;</span><span className="lg:hidden">Test</span><span className="hidden lg:inline">test</span></>}</button>
      <button onClick={() => sure.current.showModal()} disabled={!ready || !count || Boolean(state.busy)} className={`${blue} ${size} order-1 lg:order-2 flex-1 lg:flex-none px-6`}>{state.progress ? `Sent to ${state.progress.done} of ${state.progress.total}` : count ? `Send to ${people(count)}` : "No subscribers yet"}</button>
    </>
  );
  return (
    <div className="h-[100dvh] flex flex-col bg-apple-card text-apple-text font-sans">
      <header className="safe-x flex-none relative z-10 border-b border-apple-border">
        <div className="h-[60px] lg:h-[68px] px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-5">
            <span className="hidden lg:block"><Logo /></span>
            <h1 className="min-w-0 truncate text-[16px] lg:text-[15px] font-semibold lg:pl-5 lg:border-l lg:border-apple-border">Newsletter</h1>
          </div>
          <div className="lg:hidden flex-none"><Tabs label="Show" options={{ write: "Write", preview: "Preview" }} value={view} onChange={setView} /></div>
          <div className="flex-none flex items-center gap-3">
            <div className="hidden lg:flex gap-3">{buttons("h-11 text-[15px]")}</div>
            <Account user={office.user} onSignOut={() => ask("leave").finally(() => setState({ signIn: true }))} />
          </div>
        </div>
      </header>

      <main className="flex-1 min-h-0 lg:grid lg:grid-cols-2">
        <div className={`h-full overflow-y-auto overscroll-contain ${view === "write" ? "" : "hidden lg:block"}`}>
          {/* Can't be changed while it is going out, or some would get a different one. */}
          <fieldset disabled={state.busy === "send"} className="min-w-0 px-4 sm:px-8 lg:px-11 pt-6 lg:pt-8 pb-10">
            {(state.error || state.said || state.progress) && (
              <p role={state.error ? "alert" : "status"} className={`mb-6 px-4 py-3 rounded-xl text-[15px] font-medium ${state.error ? "bg-[#fdecea] text-[#8a1c12]" : "bg-[#e8f1fd] text-[#0a3d8f]"}`}>
                {state.error || state.said || "Sending. Keep this page open until it's done."}
              </p>
            )}
            <label className={label}>
              Heading
              <input value={draft.heading} onChange={(event) => change({ heading: event.target.value })} maxLength={120} placeholder="Such as Happy New Year." className="mt-1.5 pb-4 w-full text-[28px] sm:text-[32px] font-semibold tracking-[-0.035em] text-apple-text bg-transparent border-b border-apple-border outline-none focus:border-apple-blue placeholder:text-apple-subtext/60" />
            </label>
            <p className="mt-2 text-[13.5px] text-apple-subtext">This is the subject of the email too.</p>
            <label className={`${label} mt-7`}>
              Introduction
              <textarea ref={intro} value={draft.intro} onChange={(event) => change({ intro: event.target.value })} maxLength={6000} spellCheck placeholder="What have you been up to?" className="mt-2 pb-4 w-full min-h-[150px] text-[17px] lg:text-[18px] leading-[1.6] font-normal text-apple-text bg-transparent border-b border-apple-border outline-none focus:border-apple-blue resize-none overflow-hidden placeholder:text-apple-subtext/60" />
            </label>
            <fieldset className="mt-7">
              <legend className={label}>Posts to include</legend>
              <p className="mt-1 text-[13.5px] text-apple-subtext">The first one you choose is the large one.</p>
              <ul className="mt-2">
                {office.posts.map((post) => {
                  const at = draft.posts.indexOf(post.url);
                  return (
                    <li key={post.url}>
                      <label className="flex items-center gap-3.5 min-h-[50px] text-[16px] cursor-pointer">
                        <input type="checkbox" checked={at >= 0} onChange={() => toggle(post.url)} className="peer sr-only" />
                        <span aria-hidden="true" className={`flex-none w-6 h-6 grid place-items-center rounded-[7px] border-[1.5px] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-apple-blue ${at >= 0 ? "bg-apple-button border-transparent text-white" : "border-apple-border"}`}>{at >= 0 && <Check className="w-4 h-4" strokeWidth={3} />}</span>
                        <span className="min-w-0 break-words">{post.title}{at === 0 && <span className="ml-2 text-[13.5px] text-apple-subtext">Large</span>}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
            <Subscribers list={office.people} onRemove={remove} />
          </fieldset>
        </div>
        <div className={`h-full flex flex-col bg-[#e8e8ed] ${view === "preview" ? "" : "hidden lg:flex"}`}>
          <p className="hidden lg:flex flex-none items-center gap-2 px-6 pt-5 pb-1 text-[13.5px] font-medium text-[#6e6e73]"><span className="w-2 h-2 rounded-full bg-[#30b158]" />Live preview</p>
          <iframe title="Preview of the newsletter" srcDoc={preview} sandbox="allow-popups" className="flex-1 w-full border-0" />
        </div>
      </main>

      <footer className="safe-x lg:hidden flex-none border-t border-apple-border">
        <div className="flex gap-2.5 px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))]">{buttons("h-[50px] text-[17px]")}</div>
      </footer>

      <dialog ref={sure} aria-labelledby="sure" className="letter-sure m-auto p-7 w-[420px] max-w-[calc(100vw-2rem)] rounded-3xl bg-apple-card text-apple-text font-sans">
        <h2 id="sure" className="text-[26px] leading-tight font-semibold tracking-[-0.03em]">Send it to everyone?</h2>
        <p className="mt-3 text-[17px] leading-[1.45] text-apple-subtext break-words">“{draft.heading.trim()}” goes to {people(count)}, each in an email of their own. It can&apos;t be taken back.{count > 10 && ` It takes about ${Math.max(1, Math.ceil(count / 30))} minute${count > 30 ? "s" : ""}, and this page needs to stay open.`}</p>
        <div className="mt-7 flex gap-3">
          <button onClick={() => sure.current.close()} autoFocus className={`${plain} flex-1 h-[50px] text-[17px]`}>Not yet</button>
          <button onClick={sendAll} className={`${blue} flex-1 h-[50px] text-[17px]`}>Send</button>
        </div>
      </dialog>
    </div>
  );
}
