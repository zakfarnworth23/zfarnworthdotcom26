import React, { useEffect, useRef, useState } from "react";
import { Redo2, Undo2 } from "lucide-react";
import { newsletter } from "../../build/issue.js";
import { Account, blue, Card, Logo, note, plain, SignIn } from "../letter/Shell.jsx";
import Tabs from "../letter/Tabs.jsx";
import { copyOf, newBlock, STARTS } from "../office/blocks.js";
import Designer from "../office/Designer.jsx";
import Invite from "../office/Invite.jsx";
import { keep, recall } from "../office/store.js";
import { plainWords } from "../office/words.js";

const ask = (action, extra) =>
  fetch("/api/office", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...extra }) }).then((response) => response.json());

const day = (time) => new Date(time).toLocaleDateString("en-GB", { dateStyle: "long" });
const people = (count) => `${count} ${count === 1 ? "person" : "people"}`;
const headingOf = ({ blocks }) => plainWords(blocks.find(({ type }) => type === "heading")?.words);

/** A draft from before the newsletter had blocks. */
function oldDraft(posts) {
  try {
    const { heading, intro, posts: urls = [] } = JSON.parse(localStorage.getItem("newsletter-draft"));
    localStorage.removeItem("newsletter-draft");
    if (!heading && !intro) return null;
    return {
      subject: heading || "",
      preview: "",
      blocks: [
        newBlock("heading", {}, { words: [{ text: heading || "Hello." }], size: "large" }),
        ...(intro ? [newBlock("text", {}, { words: [{ text: intro }] })] : []),
        ...urls.filter((url) => posts.some((post) => post.url === url)).map((url) => newBlock("post", {}, { url })),
      ],
    };
  } catch {
    return null;
  }
}

/** The newsletter being designed, with undo and redo. */
function useIssue() {
  const [state, setState] = useState(null);
  const since = useRef({});
  const change = (issue, name) =>
    setState((now) => {
      // Typing undoes a stretch at a time, rather than a letter at a time.
      const same = name && since.current.name === name && Date.now() - since.current.at < 1200;
      since.current = { name, at: Date.now() };
      return { issue, back: same ? now.back : [...now.back, now.issue].slice(-80), forward: [] };
    });
  const step = (from, to) => () =>
    setState((now) => {
      since.current = {};
      if (!now?.[from].length) return now;
      return { ...now, issue: now[from].at(-1), [from]: now[from].slice(0, -1), [to]: [...now[to], now.issue] };
    });
  const start = (issue) => setState({ issue, back: [], forward: [] });
  return { ...state, change, start, undo: step("back", "forward"), redo: step("forward", "back") };
}

function download(name, data) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

function Subscribers({ list, onRemove }) {
  const [find, setFind] = useState("");
  const shown = list.filter(({ email, name }) => `${name || ""} ${email}`.toLowerCase().includes(find.trim().toLowerCase()));
  return (
    <section>
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-[36px] sm:text-[44px] font-semibold tracking-[-0.045em]">Subscribers.</h1>
        <span className="text-[15px] text-apple-subtext">{people(list.length)}</span>
      </div>
      {list.length > 5 && <input value={find} onChange={(event) => setFind(event.target.value)} type="search" aria-label="Find a subscriber" placeholder="Find someone" className="mt-4 w-full h-11 px-4 rounded-full text-[15px] bg-apple-bg border border-apple-border outline-none focus:border-apple-blue" />}
      {!list.length && <p className="mt-3 text-[15px] text-apple-subtext">Nobody yet. People appear here once they have confirmed.</p>}
      <ul className="mt-3">
        {shown.map((person) => (
          <li key={person.email} className="py-3 border-t border-apple-border first:border-0 flex items-center justify-between gap-4">
            <span className="min-w-0 text-[15.5px] break-words">{person.name && <strong className="font-semibold">{person.name}, </strong>}{person.email}<span className="block text-[13.5px] text-apple-subtext">Confirmed {day(person.confirmed)}</span></span>
            <span className="flex-none flex gap-4 text-[14.5px] font-medium">
              <button onClick={() => download("newsletter-details.json", { email: person.email, ...(person.name && { firstName: person.name }), confirmed: person.confirmed, agreedTo: "Zak Farnworth's newsletter: latest projects and news by email, once a month at most.", keptIn: "Microsoft 365 mailbox of contact@farnworth.org.uk" })} aria-label={`Download what is held about ${person.email}`} className="min-h-[44px] text-apple-blue hover:underline underline-offset-4">Copy</button>
              <button onClick={() => onRemove(person.email)} aria-label={`Remove ${person.email}`} className="min-h-[44px] text-[#c5221f] dark:text-[#ff6b63] hover:underline underline-offset-4">Remove</button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** What has gone out, from this browser. */
function Sent({ list, posts, onUse, joiners, onJoiners }) {
  const [open, setOpen] = useState(null);
  const [state, setState] = useState({});
  const [newest] = list;
  const sameMonth = newest && new Date(newest.date).toISOString().slice(0, 7) === new Date().toISOString().slice(0, 7);
  const change = async (...what) => {
    setState({ busy: true });
    setState({ error: await onJoiners(...what) });
  };
  return (
    <section>
      <h1 className="text-[36px] sm:text-[44px] font-semibold tracking-[-0.045em]">Sent.</h1>
      <p className="mt-2 text-[15px] text-apple-subtext">{list.length ? "Newsletters you've sent from this browser. Who they went to isn't kept here." : "Nothing yet. What you send from this browser is kept here, to read again or start from."}</p>
      {(joiners || sameMonth) && (
        <div className="mt-6 p-5 sm:p-6 rounded-2xl bg-apple-bg flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <p className="max-w-[32em] text-[15.5px] leading-normal text-apple-subtext">
            <strong className="block font-semibold text-apple-text">People who join this month {joiners ? "get this straight away" : "don't get a newsletter until next month"}</strong>
            {joiners ? `“${joiners.subject}” is sent as soon as they confirm.` : `Would you like them to get “${newest.issue.subject}” as soon as they confirm?`}
            {state.error && <span role="alert" className="block mt-1 text-[#c5221f] dark:text-[#ff6b63]">{state.error}</span>}
          </p>
          <button onClick={() => (joiners ? change("forget") : change("keep", newest.issue))} disabled={state.busy} className={`${plain} h-11 px-5 text-[15px]`}>{state.busy ? "One moment…" : joiners ? "Stop sending it" : "Send it to them"}</button>
        </div>
      )}
      <ul className="mt-5">
        {list.map((one, at) => (
          <li key={one.date} className="py-4 border-t border-apple-border">
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <span className="min-w-0 text-[17px] font-medium break-words">{one.issue.subject}<span className="block text-[14px] font-normal text-apple-subtext">{day(one.date)}, to {people(one.count)}</span></span>
              <span className="flex gap-5 text-[15px] font-medium text-apple-blue">
                <button onClick={() => setOpen(open === at ? null : at)} aria-expanded={open === at} className="min-h-[44px] hover:underline underline-offset-4">{open === at ? "Close" : "Read"}</button>
                <button onClick={() => onUse(one.issue)} className="min-h-[44px] hover:underline underline-offset-4">Use again</button>
              </span>
            </div>
            {open === at && <iframe title={one.issue.subject} sandbox="allow-popups" srcDoc={readable(one, posts)} className="mt-3 w-full h-[70vh] border border-apple-border" />}
          </li>
        ))}
      </ul>
    </section>
  );
}
// Pictures that went inside the email are put back in place to read it here.
function readable({ issue, date }, posts) {
  const { html, attachments } = newsletter({ ...issue, posts, from: window.location.origin, confirmed: date, date: new Date(date) });
  return attachments.reduce((page, { cid, type, data }) => page.replaceAll(`cid:${cid}`, `data:${type};base64,${data}`), html).replace("<head>", '<head><base target="_blank">');
}

/** Where Zak designs the newsletter and looks after its list. */
export default function Office() {
  const [office, setOffice] = useState(null);
  const { issue, back, forward, change, start, undo, redo } = useIssue();
  const [past, setPast] = useState([]);
  const [state, setState] = useState({});
  const [view, setView] = useState("design");
  const [size, setSize] = useState("laptop");
  const sure = useRef(null);
  const sending = useRef(false);

  useEffect(() => {
    Promise.all([ask("open"), recall("draft"), recall("sent")])
      .then(([answer, draft, sent]) => {
        if (answer.signIn) return setState({ signIn: true });
        if (!answer.ok) return setState({ closed: answer.error });
        start(draft || oldDraft(answer.posts) || STARTS.latest.make(answer.posts));
        setPast(sent || []);
        setOffice(answer);
      })
      .catch(() => setState({ closed: "This page couldn't load. Check your connection and refresh." }));
  }, []);

  useEffect(() => {
    if (!issue) return;
    const wait = setTimeout(() => keep("draft", issue).then((kept) => !kept && setState((now) => ({ ...now, unkept: true }))), 400);
    return () => clearTimeout(wait);
  }, [issue]);

  useEffect(() => {
    const keys = (event) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || view !== "design" || sending.current) return;
      const key = event.key.toLowerCase();
      if (key !== "z" && !(key === "y" && event.ctrlKey)) return;
      event.preventDefault();
      if (key === "y" || event.shiftKey) redo();
      else undo();
    };
    // Closing the page part way through leaves some people waiting.
    const warn = (event) => sending.current && event.preventDefault();
    window.addEventListener("keydown", keys);
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("keydown", keys);
      window.removeEventListener("beforeunload", warn);
    };
  }, [view]);

  if (state.signIn) return <SignIn title="Newsletter." href="/api/signin">Sign in to write the newsletter. Only Zak&apos;s account can.</SignIn>;
  if (!office) {
    return state.closed ? <Card title="Newsletter."><p role="status" className={note}>{state.closed}</p></Card> : <div role="status" aria-label="Loading" className="min-h-[100dvh] bg-apple-bg" />;
  }

  const usual = headingOf(issue) || "My latest news";
  const ready = { ...issue, subject: issue.subject.trim() || usual };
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
    if (await attempt(() => ask("test", { issue: ready }))) setState({ said: `A test is on its way to ${office.user}.` });
  };
  // Returns what went wrong, if anything did.
  const setJoiners = async (action, issue) => {
    const answer = await ask(action, { issue }).catch(() => null);
    if (answer?.signIn) setState({ signIn: true });
    if (!answer?.ok) return answer?.error || "That didn't work. Check your connection and try again.";
    setOffice((now) => ({ ...now, joiners: answer.joiners || null }));
    return null;
  };
  const sendAll = async () => {
    sure.current.close();
    sending.current = true;
    let missed = 0;
    setState({ busy: "send", progress: { done: 0, total: office.people.length } });
    for (;;) {
      const answer = await attempt(() => ask("send", { issue: ready }));
      if (!answer) break;
      missed += answer.missed;
      setState({ busy: "send", progress: { done: answer.total - answer.left, total: answer.total } });
      if (!answer.left) {
        const next = [{ date: Date.now(), count: answer.total - missed, issue: ready }, ...past].slice(0, 12);
        setPast(next);
        keep("sent", next);
        // For anyone who joins later this month.
        const problem = await setJoiners("keep", ready);
        setState({ sent: answer.total - missed, missed, problem });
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
  const invite = (details) =>
    ask("invite", details).then(
      (answer) => {
        if (answer.signIn) setState({ signIn: true });
        return answer;
      },
      () => null
    );
  const edit = (next, name) => {
    change(next, name);
    if (state.error || state.said) setState({});
  };
  const useAgain = (old) => {
    edit({ ...old, blocks: old.blocks.map(copyOf) });
    setView("design");
  };

  if (state.sent !== undefined) {
    return (
      <Card title="On its way.">
        <p role="status" className={note}>Your newsletter has gone to {people(state.sent)}.{state.missed ? ` Microsoft wouldn't take ${state.missed} of the addresses.` : ""} {state.problem ? "It couldn't be kept for people who join later this month. You can try again under Sent." : "Anyone who joins later this month gets it as soon as they confirm."}</p>
        <button onClick={() => { start(STARTS.latest.make(office.posts)); setState({}); }} className={`${plain} mt-8 px-7 min-h-[52px] text-[17px]`}>Design another</button>
      </Card>
    );
  }

  const count = office.people.length;
  const busy = Boolean(state.busy);
  const tabs = (className) => <div className={className}><Tabs label="Show" options={{ design: "Design", people: "Subscribers", sent: "Sent" }} value={view} onChange={setView} /></div>;
  const icon = "w-11 h-11 grid place-items-center rounded-full hover:bg-black/[0.06] dark:hover:bg-white/10 disabled:opacity-30";
  const steps = (
    <span className="flex">
      <button onClick={undo} disabled={!back.length || busy} aria-label="Undo" className={icon}><Undo2 className="w-5 h-5" /></button>
      <button onClick={redo} disabled={!forward.length || busy} aria-label="Redo" className={icon}><Redo2 className="w-5 h-5" /></button>
    </span>
  );
  const message = state.error || state.said || (state.progress && "Sending. Keep this page open until it's done.") || (state.unkept && "This browser isn't keeping your draft, so don't close the page before you send it.");
  return (
    <div className="h-[100dvh] flex flex-col bg-apple-card text-apple-text font-sans">
      <header className="safe-x flex-none relative z-30 border-b border-apple-border">
        <div className="h-[60px] lg:h-[68px] px-4 lg:px-5 flex items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-5">
            <span className="hidden xl:block"><Logo /></span>
            {tabs("hidden lg:block")}
            <h1 className="lg:hidden truncate text-[16px] font-semibold">Newsletter</h1>
          </div>
          <div className="flex-none flex items-center gap-2 lg:gap-2.5">
            {view === "design" && <div className="hidden lg:flex items-center gap-2">{steps}<Tabs label="Show it as on a" options={{ laptop: "Laptop", phone: "Phone" }} value={size} onChange={setSize} /></div>}
            <button onClick={test} disabled={busy} className={`${plain} h-10 lg:h-11 px-4 text-[15px]`}>{state.busy === "test" ? "Sending…" : <><span className="hidden lg:inline">Send me a test</span><span className="lg:hidden">Test</span></>}</button>
            <button onClick={() => sure.current.showModal()} disabled={busy || !count} className={`${blue} h-10 lg:h-11 px-4 lg:px-5 text-[15px]`}>{state.progress ? `${state.progress.done} of ${state.progress.total}` : count ? <>Send<span className="hidden lg:inline">&nbsp;to {people(count)}</span></> : <><span className="lg:hidden">Send</span><span className="hidden lg:inline">No subscribers yet</span></>}</button>
            <Account user={office.user} onSignOut={() => ask("leave").finally(() => setState({ signIn: true }))} />
          </div>
        </div>
        <div className="lg:hidden flex items-center justify-between px-3 pb-2.5">{tabs("")}{view === "design" && steps}</div>
      </header>
      {message && <p role={state.error ? "alert" : "status"} className={`flex-none px-5 py-3 text-center text-[15px] font-medium ${state.error ? "bg-[#fdecea] text-[#8a1c12]" : "bg-[#e8f1fd] text-[#0a3d8f]"}`}>{message}</p>}

      {view === "design" ? (
        <Designer issue={issue} usual={usual} posts={office.posts} last={past[0]?.issue} size={size} busy={state.busy === "send"} onChange={edit} />
      ) : (
        <main className="flex-1 min-h-0 overflow-y-auto">
          <div className="max-w-[820px] mx-auto px-4 sm:px-8 py-9 sm:py-14">
            {view === "people" ? <><Subscribers list={office.people} onRemove={remove} /><div className="mt-14"><Invite join={office.join} onInvite={invite} /></div></> : <Sent list={past} posts={office.posts} onUse={useAgain} joiners={office.joiners} onJoiners={setJoiners} />}
          </div>
        </main>
      )}

      <dialog ref={sure} aria-labelledby="sure" className="letter-sure m-auto p-7 w-[420px] max-w-[calc(100vw-2rem)] rounded-3xl bg-apple-card text-apple-text font-sans">
        <h2 id="sure" className="text-[26px] leading-tight font-semibold tracking-[-0.03em]">Send it to everyone?</h2>
        <p className="mt-3 text-[17px] leading-[1.45] text-apple-subtext break-words">“{ready.subject}” goes to {people(count)}, each in an email of their own. It can&apos;t be taken back.{count > 10 && ` It takes about ${Math.max(1, Math.ceil(count / 30))} minute${count > 30 ? "s" : ""}, and this page needs to stay open.`}</p>
        <div className="mt-7 flex gap-3">
          <button onClick={() => sure.current.close()} autoFocus className={`${plain} flex-1 h-[50px] text-[17px]`}>Not yet</button>
          <button onClick={sendAll} className={`${blue} flex-1 h-[50px] text-[17px]`}>Send</button>
        </div>
      </dialog>
    </div>
  );
}
