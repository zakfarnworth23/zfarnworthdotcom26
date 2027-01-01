import React, { useEffect, useRef, useState } from "react";
import Layout from "../components/Layout.jsx";
import SignUp from "../components/SignUp.jsx";

const params = new URLSearchParams(window.location.search);
const link = params.get("confirm") || params.get("leave") || "";
const start = params.has("confirm") ? "confirm" : params.has("leave") ? "leaving" : "join";
// Taken out of the address, so that it isn't left in the history or copied.
if (link) window.history.replaceState(null, "", "/newsletter");

const act = (action) =>
  fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, link }) })
    .then((response) => response.json())
    .catch(() => ({ error: "That didn't work. Check your connection and try again." }));

const button = "mt-9 inline-flex items-center px-8 min-h-[56px] rounded-full text-[17px] font-medium bg-white text-[#0a3d8f] hover:bg-[#dbe6fb] disabled:opacity-60 transition-colors";

/** Joining, confirming and leaving the newsletter. */
export default function Newsletter() {
  const [step, setStep] = useState(start);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const left = useRef(false);

  const run = async (action, next) => {
    setBusy(true);
    setError("");
    const answer = await act(action);
    setBusy(false);
    if (answer.ok) setStep(answer.sent ? "both" : next);
    else setError(answer.error || "That didn't work. Please try again.");
  };
  // One press in the email is enough to leave.
  useEffect(() => {
    if (start !== "leaving" || left.current) return;
    left.current = true;
    run("leave", "left");
  }, []);

  const views = {
    join: ["Keep in touch.", "My latest projects and news by email, once a month at most."],
    // A press here, as some email systems open every link by themselves.
    confirm: ["One last press.", "Press the button and the newsletter is yours."],
    both: ["You're in.", "Thank you. This month's newsletter is on its way to you now, and you can leave at any time from the link at the bottom of it."],
    joined: ["You're in.", "Thank you. The next newsletter will come to your inbox, and you can leave at any time from the link at the bottom of it."],
    leaving: [error ? "Not yet." : "One moment.", error ? "" : "Taking you off the list."],
    left: ["You've left.", "Your address has been deleted, and you won't get any more. Thank you for reading."],
  };
  const [title, words] = views[step];
  return (
    <Layout page="newsletter">
      <main className="safe-x text-white bg-gradient-to-t from-[#052250] to-[#0a3d8f] to-80%">
        <div className="max-w-[860px] mx-auto px-4 sm:px-10 py-20 sm:py-32 min-h-[74vh]">
          <h1 className="text-[clamp(3.25rem,8vw,7rem)] leading-none font-semibold tracking-[-0.05em]">{title}</h1>
          <p role="status" className="mt-6 max-w-[32em] text-[20px] sm:text-[23px] leading-[1.45] text-[#dbe6fb] text-pretty">{words}</p>
          {step === "join" && (__NEWSLETTER__ ? <div className="mt-10 max-w-[640px]"><SignUp /></div> : <p className="mt-8 text-[19px]">It isn&apos;t open yet. Please come back soon.</p>)}
          {step === "confirm" && <button onClick={() => run("confirm", "joined")} disabled={busy} className={button}>{busy ? "One moment…" : "Confirm"}</button>}
          {error && <p role="alert" className="mt-7 text-[18px] font-semibold">{error}</p>}
          {step === "leaving" && error && <button onClick={() => run("leave", "left")} disabled={busy} className={button}>Try again</button>}
          {(step === "joined" || step === "both" || step === "left") && <a href="/news" className={button}>See the latest news</a>}
        </div>
      </main>
    </Layout>
  );
}
