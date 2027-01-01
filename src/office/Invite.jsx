import React, { useState } from "react";
import { Check } from "lucide-react";
import { blue, plain } from "../letter/Shell.jsx";

const WORDS = "I write a newsletter with my latest projects and news, once a month at most. You can sign up here:";
const field = "mt-1.5 w-full px-4 py-3 rounded-xl text-[16px] font-normal text-apple-text bg-apple-card border border-apple-border outline-none focus:border-apple-blue";
const label = "block text-[14px] font-semibold text-apple-subtext";
const listOf = (emails) => emails.join(", ");

/** Two ways to invite people: a link to share, and an email to those who've asked. */
export default function Invite({ join, onInvite }) {
  const [copied, setCopied] = useState("");
  const [emails, setEmails] = useState("");
  const [line, setLine] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [state, setState] = useState({});

  const copy = async (what, text) => {
    await navigator.clipboard.writeText(text).then(() => setCopied(what), () => setCopied("failed"));
    setTimeout(() => setCopied(""), 2500);
  };
  const submit = async (event) => {
    event.preventDefault();
    setState({ busy: true });
    const answer = await onInvite({ emails: emails.split(/[\s,;]+/).filter(Boolean), line, agreed });
    if (!answer?.ok) return setState({ error: answer?.error || "That didn't work. Please try again." });
    setState(answer);
    setEmails(listOf(answer.missed));
    setAgreed(false);
  };

  return (
    <section className="p-5 sm:p-8 rounded-3xl bg-apple-bg">
      <h2 className="text-[26px] sm:text-[30px] leading-tight font-semibold tracking-[-0.035em]">Invite people.</h2>
      <p className="mt-3 text-[16px] leading-normal text-apple-subtext">Share the link anywhere, such as LinkedIn or your email signature. Anyone can use it, and they choose for themselves.</p>
      <p className="mt-4 px-4 py-3 rounded-xl text-[16px] font-medium break-all bg-apple-card border border-apple-border">{join.replace(/^https?:\/\//, "")}</p>
      <div className="mt-3 flex flex-wrap gap-2.5">
        <button onClick={() => copy("link", join)} className={`${blue} h-11 px-5 text-[15px]`}>{copied === "link" ? "Copied" : "Copy the link"}</button>
        <button onClick={() => copy("words", `${WORDS} ${join}`)} className={`${plain} h-11 px-5 text-[15px]`}>{copied === "words" ? "Copied" : "Copy it with a message"}</button>
        <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(join)}`} target="_blank" rel="noreferrer" className={`${plain} h-11 px-5 text-[15px]`}>Share on LinkedIn</a>
        {navigator.share && <button onClick={() => navigator.share({ text: WORDS, url: join }).catch(() => {})} className={`${plain} h-11 px-5 text-[15px] lg:hidden`}>Share…</button>}
      </div>
      <p role="status" className={copied === "failed" ? "mt-3 text-[15px]" : "sr-only"}>{copied === "failed" ? "Your browser wouldn't copy it. Select the link above instead." : copied && "Copied"}</p>

      <form onSubmit={submit} className="mt-9 pt-7 border-t border-apple-border">
        <h3 className="text-[20px] font-semibold tracking-[-0.02em]">Or invite someone by email</h3>
        <p className="mt-1.5 text-[15px] leading-normal text-apple-subtext">For people who&apos;ve told you they&apos;d like it. They only join if they press the button in the email.</p>
        <label className={`${label} mt-5`}>
          Email addresses, up to 10
          <textarea value={emails} onChange={(event) => setEmails(event.target.value)} required rows={2} autoCapitalize="none" spellCheck={false} placeholder="name@example.com, another@example.com" className={field} />
        </label>
        <label className={`${label} mt-4`}>
          A line of your own, if you like
          <textarea value={line} onChange={(event) => setLine(event.target.value)} maxLength={500} rows={2} placeholder="It was good to see you last week." className={field} />
        </label>
        <label className="mt-5 flex items-start gap-3 text-[15.5px] leading-snug cursor-pointer">
          <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} required className="peer sr-only" />
          <span aria-hidden="true" className={`flex-none w-6 h-6 grid place-items-center rounded-[7px] border-[1.5px] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-apple-blue ${agreed ? "bg-apple-button border-transparent text-white" : "border-apple-subtext"}`}>{agreed && <Check className="w-4 h-4" strokeWidth={3} />}</span>
          <span className="pt-0.5">Each of them has told me they&apos;d like to be invited, and hasn&apos;t unsubscribed before.</span>
        </label>
        <button disabled={state.busy || !agreed || !emails.trim()} className={`${blue} mt-6 h-12 px-7 text-[16px]`}>{state.busy ? "Sending…" : "Send invitation"}</button>
        {(state.error || state.ok) && (
          <p role={state.error ? "alert" : "status"} className="mt-4 text-[15.5px] leading-normal font-medium break-words">
            {state.error}
            {state.sent?.length > 0 && <>Invited {listOf(state.sent)}. </>}
            {state.already?.length > 0 && <>Already subscribed: {listOf(state.already)}. </>}
            {state.missed?.length > 0 && <>Couldn&apos;t send to {listOf(state.missed)}. They&apos;re still in the box, so you can try again in a minute.</>}
          </p>
        )}
      </form>
    </section>
  );
}
