import React, { useEffect, useMemo, useRef, useState } from "react";
import { Redo2, Undo2 } from "lucide-react";
import { checkIssue, newsletter, partsIn } from "../../build/issue.js";
import { useComposed } from "../office/compose.js";
import { Account, blue, Card, Logo, note, plain, SignIn } from "../letter/Shell.jsx";
import Tabs from "../letter/Tabs.jsx";
import { copyOf, newBlock, STARTS } from "../office/blocks.js";
import Designer from "../office/Designer.jsx";
import Invite from "../office/Invite.jsx";
import SendPage from "../office/SendPage.jsx";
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

const newId = () => Math.random().toString(36).slice(2, 10);

/** The newsletter being designed, with undo and redo. */
function useIssue() {
  const [state, setState] = useState(null);
  const since = useRef({});
  const change = (issue, name) =>
    setState((now) => {
      // Typing undoes a stretch at a time, rather than a letter at a time.
      const same = name && since.current.name === name && Date.now() - since.current.at < 1200;
      since.current = { name, at: Date.now() };
      return { ...now, issue, touched: true, back: same ? now.back : [...now.back, now.issue].slice(-80), forward: [] };
    });
  const step = (from, to) => () =>
    setState((now) => {
      since.current = {};
      if (!now?.[from].length) return now;
      return { ...now, issue: now[from].at(-1), [from]: now[from].slice(0, -1), [to]: [...now[to], now.issue] };
    });
  // `touched` is false until it is worth keeping: a template nobody has changed isn't.
  const start = (issue, id = newId(), touched = false) => setState({ id, issue, touched, back: [], forward: [] });
  return { ...state, change, start, undo: step("back", "forward"), redo: step("forward", "back") };
}

/** What is still missing, as { id, message } of each block that has a problem. */
function problemsIn(issue, posts) {
  const check = (blocks) => {
    try {
      checkIssue({ ...issue, blocks }, posts);
    } catch (error) {
      return error.message;
    }
    return null;
  };
  const found = issue.blocks.map((block) => ({ id: block.id, message: check([block]) })).filter(({ message }) => message);
  const whole = found.length ? null : check(issue.blocks);
  return whole ? [{ id: null, message: whole }] : found;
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

const NONE = [];

/** One saved or sent newsletter, which can be read, opened and deleted. */
function Kept({ one, note, posts, use, onUse, onDelete }) {
  const [open, setOpen] = useState(false);
  const blocks = useComposed(open ? one.issue.blocks : NONE);
  const name = one.issue.subject || headingOf(one.issue) || "Without a heading";
  const button = "min-h-[44px] hover:underline underline-offset-4";
  return (
    <li className="py-4 border-t border-apple-border">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <span className="min-w-0 text-[17px] font-medium break-words">{name}<span className="block text-[14px] font-normal text-apple-subtext">{note}</span></span>
        <span className="flex gap-5 text-[15px] font-medium text-apple-blue">
          <button onClick={() => setOpen(!open)} aria-expanded={open} className={button}>{open ? "Close" : "Read"}</button>
          <button onClick={onUse} className={button}>{use}</button>
          <button onClick={onDelete} aria-label={`Delete ${name}`} className={`${button} text-[#c5221f] dark:text-[#ff6b63]`}>Delete</button>
        </span>
      </div>
      {open && <iframe title={name} sandbox="allow-popups" srcDoc={readable({ ...one, issue: { ...one.issue, blocks } }, posts)} className="mt-3 w-full h-[70vh] border border-apple-border" />}
    </li>
  );
}

/** The newsletters kept in this browser: those saved for later, and those sent. */
function Newsletters({ drafts, current, sent, posts, onOpen, onUse, onDelete, joiners, onJoiners }) {
  const [state, setState] = useState({});
  const [newest] = sent;
  const sameMonth = newest && new Date(newest.date).toISOString().slice(0, 7) === new Date().toISOString().slice(0, 7);
  const change = async (...what) => {
    setState({ busy: true });
    setState({ error: await onJoiners(...what) });
  };
  const heading = "text-[36px] sm:text-[44px] font-semibold tracking-[-0.045em]";
  const words = "mt-2 text-[15px] text-apple-subtext";
  return (
    <>
      <section>
        <h1 className={heading}>To finish.</h1>
        <p className={words}>{drafts.length ? "Everything you start is kept here, in this browser, until you send it or delete it." : "Nothing yet. Everything you start is kept here until you send it."}</p>
        <ul className="mt-5">
          {drafts.map((one) => <Kept key={one.id} one={one} note={`Changed ${day(one.date)}${one.id === current ? ", and open now" : ""}`} posts={posts} use="Open" onUse={() => onOpen(one)} onDelete={() => onDelete("drafts", one)} />)}
        </ul>
      </section>
      <section className="mt-14">
        <h2 className={heading}>Sent.</h2>
        <p className={words}>{sent.length ? "Sent from this browser. Who they went to isn't kept here." : "Nothing yet. What you send from this browser is kept here, to read again or start from."}</p>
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
          {sent.map((one) => <Kept key={one.date} one={one} note={`${day(one.date)}, to ${people(one.count)}`} posts={posts} use="Use again" onUse={() => onUse(one.issue)} onDelete={() => onDelete("sent", one)} />)}
        </ul>
      </section>
    </>
  );
}
// Pictures that went inside the email are put back in place to read it here.
function readable({ issue, date }, posts, name) {
  const { html, attachments } = newsletter({ ...issue, posts, name, from: window.location.origin, confirmed: date, date: new Date(date) });
  return attachments.reduce((page, { cid, type, data }) => page.replaceAll(`cid:${cid}`, `data:${type};base64,${data}`), html).replace("<head>", '<head><base target="_blank">');
}

/** Where Zak designs the newsletter, sends it and looks after its list. */
export default function Office() {
  const [office, setOffice] = useState(null);
  const { id, issue, touched, back, forward, change, start, undo, redo } = useIssue();
  const [past, setPast] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [state, setState] = useState({});
  const [view, setView] = useState("design");
  const [fix, setFix] = useState(null);
  const [saved, setSaved] = useState("yes");
  const [testedOn, setTestedOn] = useState(null);
  const [toJoiners, setToJoiners] = useState(true);
  const sure = useRef(null);
  const sending = useRef(false);

  useEffect(() => {
    Promise.all([ask("open"), recall("draft"), recall("sent"), recall("drafts"), recall("open-draft")])
      .then(([answer, draft, sent, list = [], last]) => {
        if (answer.signIn) return setState({ signIn: true });
        if (!answer.ok) return setState({ closed: answer.error });
        const known = draft || oldDraft(answer.posts);
        if (known) start(known, last || undefined, list.some((one) => one.id === last));
        else start(STARTS.latest.make(answer.posts));
        setPast(sent || []);
        setDrafts(list);
        setOffice(answer);
      })
      .catch(() => setState({ closed: "This page couldn't load. Check your connection and refresh." }));
  }, []);

  // Everything is saved as it is made, a moment after each change.
  const list = useRef(drafts);
  list.current = drafts;
  const keepDrafts = (next) => {
    setDrafts(next);
    return keep("drafts", next);
  };
  const before = useRef(null);
  useEffect(() => {
    if (!issue) return;
    if (touched && before.current !== issue) setSaved("soon");
    const wait = setTimeout(async () => {
      const known = list.current.find((one) => one.id === id);
      const fresh = touched && known?.issue !== issue;
      const drafted = fresh ? keepDrafts([{ id, date: Date.now(), issue }, ...list.current.filter((one) => one.id !== id)]) : true;
      const done = await Promise.all([keep("draft", issue), keep("open-draft", id), drafted]);
      before.current = issue;
      setSaved(done.includes(false) ? "no" : "yes");
    }, 400);
    return () => clearTimeout(wait);
  }, [issue, id, touched]);

  useEffect(() => {
    const keys = (event) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || view !== "design") return;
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

  const usual = (issue && headingOf(issue)) || "My latest news";
  // Without a subject or a line beside it, the newsletter's own first words are used.
  const looks = useComposed(issue?.blocks || NONE);
  const drawn = JSON.stringify(looks.map((block) => block.drawn?.slice(-60)));
  const ready = useMemo(() => {
    if (!issue) return null;
    const first = plainWords(issue.blocks.find(({ type }) => type === "text")?.words);
    return { ...issue, blocks: looks, subject: issue.subject.trim() || usual, preview: issue.preview.trim() || first.slice(0, 150) };
  }, [issue, usual, drawn]);
  const problems = useMemo(() => (view === "send" && office ? problemsIn(ready, office.posts) : []), [view, ready, office]);
  // Posts in it that nobody can open yet.
  const waiting = useMemo(() => {
    if (view !== "send" || !office) return [];
    const begun = (value) => partsIn(office.posts, value).some(({ out }) => out);
    const notBegun = issue.blocks.filter(({ type, series }) => type === "series" && partsIn(office.posts, series).length && !begun(series));
    return [
      ...notBegun.map(({ id, series }) => ({ id, message: `No part of “${partsIn(office.posts, series)[0].series.name}” is out yet.` })),
      ...issue.blocks.flatMap((block) => [...(block.urls || []), block.url].filter(Boolean).flatMap((url) => office.posts.filter((post) => post.draft && post.url === url).map(({ title }) => ({ id: block.id, message: `“${title}” is still a draft.` })))),
    ];
  }, [view, issue, office]);
  const arrives = useMemo(() => (view === "send" && office ? readable({ issue: ready, date: Date.now() }, office.posts, "Zak") : ""), [view, ready, office]);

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
  // Looks again at which posts are out.
  const refresh = async () => {
    setState({ busy: "posts" });
    const answer = await attempt(() => ask("open"));
    if (!answer) return;
    setOffice((now) => ({ ...now, ...answer }));
    setState({});
  };
  const test = async () => {
    setState({ busy: "test" });
    if (await attempt(() => ask("test", { issue: ready }))) {
      setTestedOn(JSON.stringify(ready));
      setState({});
    }
  };
  // Returns what went wrong, if anything did.
  const setJoiners = async (action, chosen) => {
    const answer = await ask(action, { issue: chosen }).catch(() => null);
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
        keepDrafts(list.current.filter((one) => one.id !== id));
        // For anyone who joins later this month. Without it, they would get the one before.
        const problem = toJoiners ? await setJoiners("keep", ready) : office.joiners ? await setJoiners("forget") : null;
        start(STARTS.latest.make(office.posts));
        setView("design");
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
  const erase = (from, one) => {
    const name = one.issue.subject || headingOf(one.issue) || "this newsletter";
    const still = from === "sent" && one === past[0] && office.joiners ? " People who join this month will still get it, unless you press Stop sending it." : "";
    if (!window.confirm(from === "sent" ? `Delete “${name}” from here? It stays in the inboxes it went to.${still}` : `Delete “${name}”? It can't be brought back.`)) return;
    if (from === "sent") {
      const next = past.filter((other) => other !== one);
      setPast(next);
      keep("sent", next);
    } else {
      keepDrafts(drafts.filter((other) => other !== one));
      if (one.id === id) start(STARTS.latest.make(office.posts));
    }
  };
  const show = (next) => {
    setView(next);
    setFix(null);
    if (state.error) setState({});
  };
  const edit = (next, name) => {
    change(next, name);
    if (state.error) setState({});
  };
  const openSaved = (one) => {
    if (one.id !== id) start(one.issue, one.id, true);
    show("design");
  };
  const useAgain = (old) => {
    start({ ...old, blocks: old.blocks.map(copyOf) }, newId(), true);
    show("design");
  };

  if (state.sent !== undefined) {
    return (
      <Card title="On its way.">
        <p role="status" className={note}>Your newsletter has gone to {people(state.sent)}.{state.missed ? ` Microsoft wouldn't take ${state.missed} of the addresses.` : ""} {state.problem ? (toJoiners ? "It couldn't be kept for people who join later this month. You can try again under Newsletters." : "People who join later this month may still get the one before. You can stop that under Newsletters.") : toJoiners ? "Anyone who joins later this month gets it as soon as they confirm." : ""}</p>
        <button onClick={() => setState({})} className={`${plain} mt-8 px-7 min-h-[52px] text-[17px]`}>Design another</button>
      </Card>
    );
  }

  const count = office.people.length;
  const tabs = <Tabs label="Show" options={{ design: "Design", people: "People", sent: "Newsletters" }} value={view} onChange={show} />;
  const icon = "w-11 h-11 grid place-items-center rounded-full hover:bg-black/[0.06] dark:hover:bg-white/10 disabled:opacity-30";
  const designing = view === "design";
  return (
    <div className="h-[100dvh] flex flex-col bg-apple-card text-apple-text font-sans">
      {view === "send" ? (
        <SendPage
          {...{ issue, ready, usual, problems, waiting, toJoiners }}
          looking={state.busy === "posts"}
          onLook={refresh}
          html={arrives}
          people={count}
          user={office.user}
          tested={testedOn === JSON.stringify(ready)}
          testing={state.busy === "test"}
          progress={state.progress}
          error={state.error}
          onBack={() => show("design")}
          onFix={(block) => { show("design"); setFix(block); }}
          onChange={(part) => edit({ ...issue, ...part }, `inbox ${Object.keys(part)}`)}
          onTest={test}
          onJoiners={setToJoiners}
          onSend={() => sure.current.showModal()}
        />
      ) : (
        <>
          <header className="safe-x flex-none relative z-30 border-b border-apple-border">
            <div className="h-[60px] lg:h-[68px] px-4 lg:px-5 flex items-center justify-between gap-3">
              <div className="min-w-0 flex items-center gap-5">
                <span className="hidden xl:block"><Logo /></span>
                <div className="hidden lg:block">{tabs}</div>
                <h1 className={`lg:hidden truncate text-[16px] font-semibold ${designing ? "sr-only" : ""}`}>Newsletter</h1>
                {designing && (
                  <span className="flex -ml-3 lg:ml-0">
                    <button onClick={undo} disabled={!back.length} aria-label="Undo" className={icon}><Undo2 className="w-5 h-5" /></button>
                    <button onClick={redo} disabled={!forward.length} aria-label="Redo" className={icon}><Redo2 className="w-5 h-5" /></button>
                  </span>
                )}
              </div>
              <div className="flex-none flex items-center gap-3 lg:gap-4">
                {designing && touched && <span role="status" className="flex items-center gap-2 text-[14px] text-apple-subtext"><span aria-hidden="true" className={`w-2 h-2 rounded-full ${saved === "yes" ? "bg-[#1f8a4c]" : saved === "no" ? "bg-[#c5221f]" : "bg-[#b0b0b6]"}`} />{{ yes: "Saved", soon: "Saving…", no: "Not saved" }[saved]}</span>}
                {designing && <button onClick={() => show("send")} disabled={!issue.blocks.length} className={`${blue} h-10 lg:h-11 px-5 lg:px-6 text-[15.5px]`}>Next</button>}
                <a href="/letter" className={`${plain} hidden lg:inline-flex h-11 px-5 text-[15px]`}>Letters</a>
                <Account here="Newsletter" user={office.user} onSignOut={() => ask("leave").finally(() => setState({ signIn: true }))} />
              </div>
            </div>
            <div className="lg:hidden px-3 pb-2.5">{tabs}</div>
          </header>
          {(state.error || (designing && saved === "no")) && <p role="alert" className="flex-none px-5 py-3 text-center text-[15px] font-medium bg-[#fdecea] text-[#8a1c12]">{state.error || "This browser isn't keeping your newsletter. It may be full, or in a private window, so don't close the page before you send it."}</p>}
          {designing ? (
            <Designer key={id} issue={issue} posts={office.posts} last={past[0]?.issue} fix={fix} onChange={edit} onBegin={start} />
          ) : (
            <main className="flex-1 min-h-0 overflow-y-auto">
              <div className="max-w-[820px] mx-auto px-4 sm:px-8 py-9 sm:py-14">
                {view === "people" ? (
                  <><Subscribers list={office.people} onRemove={remove} /><div className="mt-14"><Invite join={office.join} onInvite={invite} /></div></>
                ) : (
                  <Newsletters drafts={drafts} current={id} sent={past} posts={office.posts} onOpen={openSaved} onUse={useAgain} onDelete={erase} joiners={office.joiners} onJoiners={setJoiners} />
                )}
              </div>
            </main>
          )}
        </>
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
