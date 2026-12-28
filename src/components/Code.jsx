import React, { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { highlight, languageName } from "../highlight.js";

// Longer snippets start folded, so they don't take over the post.
const FOLD_OVER = 28;
const FOLD_TO = 18;

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, and pages inside another site's frame.
    const box = document.createElement("textarea");
    box.value = text;
    box.style.cssText = "position:fixed;opacity:0";
    document.body.append(box);
    box.select();
    const done = document.execCommand("copy");
    box.remove();
    return done;
  }
}

/** A code snippet with colouring, a copy button and an optional file name. */
export default function Code({ code = "", language, title, numbers = false }) {
  // Without the blank lines that tend to come along when pasting.
  const text = (code || "").replace(/\r\n?/g, "\n").replace(/^(?:[ \t]*\n)+/, "").trimEnd();
  const count = text.split("\n").length;
  const folds = count > FOLD_OVER;

  const [coloured, setColoured] = useState({});
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState("");
  const timer = useRef(null);

  useEffect(() => {
    let current = true;
    highlight(text, language)
      .then((html) => current && setColoured({ text, language, html }))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [text, language]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    setCopied((await copyText(text)) ? "Copied" : "Couldn't copy");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(""), 2000);
  };

  const html = coloured.text === text && coloured.language === language && coloured.html;
  const label = title || languageName(language) || "Code";
  const shut = folds && !open;
  return (
    <figure className="code-block bg-[#161b22] text-[#e6edf3] border border-white/10">
      <figcaption className="flex items-center justify-between gap-4 pl-4 sm:pl-5 pr-1.5 border-b border-white/10 text-sm">
        <span className={`min-w-0 truncate ${title ? "font-mono text-[13px]" : "font-medium"}`}>{label}</span>
        <button onClick={copy} className="flex-none inline-flex items-center gap-2 px-3 min-h-[44px] text-white/80 hover:text-white transition-colors">
          {copied === "Copied" ? <Check aria-hidden="true" className="w-4 h-4" /> : <Copy aria-hidden="true" className="w-4 h-4" />}
          <span aria-live="polite">{copied || "Copy"}</span>
        </button>
      </figcaption>

      <div className="relative">
        <div
          className={`flex overflow-x-auto font-mono text-[13.5px] sm:text-[14px] leading-[1.65] ${shut ? "overflow-y-hidden" : ""}`}
          style={shut ? { maxHeight: `calc(${FOLD_TO} * 1.65em + 1rem)` } : undefined}
          tabIndex={0}
          role="region"
          aria-label={`${label} snippet`}
        >
          {numbers && (
            <pre aria-hidden="true" className="sticky left-0 flex-none py-4 pl-4 pr-3 text-right text-white/40 bg-[#161b22] border-r border-white/10 select-none">
              {Array.from({ length: count }, (_, i) => i + 1).join("\n")}
            </pre>
          )}
          <pre className="flex-1 py-4 px-4 sm:px-5">
            {html ? <code dangerouslySetInnerHTML={{ __html: html }} /> : <code>{text}</code>}
          </pre>
        </div>
        {shut && <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#161b22] to-transparent pointer-events-none" />}
      </div>

      {folds && (
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="w-full min-h-[44px] border-t border-white/10 text-sm font-medium text-[#79c0ff] hover:underline underline-offset-4">
          {open ? "Show less" : `Show all ${count} lines`}
        </button>
      )}
    </figure>
  );
}
