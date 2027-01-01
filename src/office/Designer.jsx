import React, { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Plus } from "lucide-react";
import { officeRow, PHONE } from "../../build/email.js";
import { around, blockRow, endRow, NAME, safeLink, THEMES, topRow } from "../../build/issue.js";
import { copyOf, KINDS, kindOf, newBlock, STARTS } from "./blocks.js";
import Gallery from "./Gallery.jsx";
import { months } from "./months.js";
import { readPicture } from "./pictures.js";
import Style, { Inbox } from "./Style.jsx";
import { readWords } from "./words.js";

// The email's own rules for phones, for when it is shown as one.
const scoped = (name) => PHONE.replace(/([^{}]+)\{/g, `${name} $1{`);
const phoneRules = `${scoped(".as-phone")}@media (max-width:560px){${scoped(".newsletter-page")}}`;
const table = (rows) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tbody>${rows}</tbody></table>`;
const fixedEnd = table(officeRow("") + endRow({ confirmed: Date.now() }));
const DARK = Object.fromEntries(Object.entries(THEMES).map(([name, { dark }]) => [name, dark]));
const FORMATS = { formatBold: ["text", "quote"], formatItalic: ["heading", "text", "quote"] };
const canType = (type) => ["heading", "text", "quote", "button"].includes(type);

/** One block, drawn as it is in the email, with its words open for typing. */
const Drawn = memo(function Drawn({ block, posts, theme, above, below, onWords }) {
  const box = useRef(null);
  const typed = useRef("");
  const look = (one) => JSON.stringify([one, theme, above, below]);
  const draw = look(block);
  useLayoutEffect(() => {
    // What was just typed is already on the page; drawing it again would move the cursor.
    if (draw === typed.current) return;
    typed.current = draw;
    box.current.innerHTML = table(blockRow(block, posts, { theme, above, below }));
    const words = box.current.querySelector("[data-edit]");
    if (!words) return;
    words.contentEditable = "true";
    words.spellcheck = true;
    words.setAttribute("role", "textbox");
    words.setAttribute("aria-multiline", "true");
    words.setAttribute("aria-label", kindOf(block).name);
  }, [draw, posts]);

  const input = (event) => {
    const words = event.target.closest("[data-edit]");
    if (!words) return;
    // A link that was just made has no colour of its own yet.
    words.querySelectorAll("a:not([style])").forEach((link) => (link.style.color = ["blue", "black"].includes(block.ground) ? "#ffffff" : "#0066cc"));
    const next = { ...block, words: readWords(words) };
    typed.current = look(next);
    onWords(block.id, next.words);
  };
  // React's own onBeforeInput leaves some of these out.
  useEffect(() => {
    const node = box.current;
    const handle = (event) => {
      if (event.inputType === "insertParagraph") {
        event.preventDefault();
        if (block.type !== "button") document.execCommand("insertLineBreak");
      } else if (event.inputType === "insertLineBreak" ? block.type === "button" : event.inputType.startsWith("format") && !FORMATS[event.inputType]?.includes(block.type)) {
        event.preventDefault();
      }
    };
    node.addEventListener("beforeinput", handle);
    return () => node.removeEventListener("beforeinput", handle);
  }, [block.type]);
  const paste = (event) => {
    event.preventDefault();
    const text = event.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n").replace(/^\n+|\n+$/g, "");
    text.split("\n").forEach((line, at) => {
      if (at) document.execCommand(block.type === "button" ? "insertText" : "insertLineBreak", false, " ");
      if (line) document.execCommand("insertText", false, line);
    });
  };
  return <div ref={box} onInput={input} onPaste={paste} onDrop={(event) => event.target.closest?.("[data-edit]") && event.preventDefault()} onDragStart={(event) => event.preventDefault()} onClick={(event) => event.target.closest("a") && event.preventDefault()} className="newsletter-block" />;
});

/** Bold, italic and links, for the words that are chosen. */
function Tools({ block, onCopy, onDelete, onLinked }) {
  const [link, setLink] = useState(null);
  const typing = canType(block.type);
  useEffect(() => setLink(null), [block.id]);

  const choose = (range) => {
    const now = window.getSelection();
    now.removeAllRanges();
    now.addRange(range);
  };
  const startLink = () => {
    const now = window.getSelection();
    const place = now.rangeCount ? now.getRangeAt(0).cloneRange() : null;
    const node = place && (place.startContainer.nodeType === 1 ? place.startContainer : place.startContainer.parentElement);
    const words = node?.closest(`[data-block="${block.id}"] [data-edit]`);
    const old = node?.closest("a");
    const inside = words && old && words.contains(old) ? old : null;
    if (inside) place.selectNodeContents(inside);
    if (!words || place.collapsed) return setLink({ hint: "Choose the words first" });
    setLink({ place, words, href: inside ? inside.getAttribute("href") : "", had: Boolean(inside) });
  };
  // Goes in where the cursor is, with a space before it if it needs one.
  const addName = () => {
    const now = window.getSelection();
    const spot = now.rangeCount ? now.getRangeAt(0) : null;
    const words = (spot?.startContainer.nodeType === 1 ? spot.startContainer : spot?.startContainer.parentElement)?.closest(`[data-block="${block.id}"] [data-edit]`);
    if (!words) return;
    const before = spot.startContainer.nodeType === 3 ? spot.startContainer.data.slice(0, spot.startOffset) : "";
    document.execCommand("insertText", false, `${/\S$/.test(before) ? " " : ""}${NAME}`);
  };
  const finish = (event) => {
    event.preventDefault();
    const href = link.href.trim() && safeLink(link.href);
    if (link.href.trim() && !href) return setLink({ ...link, wrong: true });
    link.words.focus();
    choose(link.place);
    if (href) document.execCommand("createLink", false, href);
    else document.execCommand("unlink");
    const words = readWords(link.words);
    setLink(null);
    onLinked(block.id, words);
  };
  const button = "h-11 px-3 text-[15px] hover:text-[#8ec1ff]";
  // Pressing these mustn't take the cursor out of the words.
  const stay = (event) => event.preventDefault();
  return (
    <div role="toolbar" aria-label="Edit this block" className={`newsletter-tools absolute z-10 right-2 bottom-[calc(100%+6px)] items-center px-1.5 rounded-xl bg-[#1d1d1f] text-white shadow-[0_6px_20px_rgb(0_0_0/0.28)] ${typing ? "flex" : "hidden lg:flex"}`}>
      {link?.place ? (
        <form onSubmit={finish} className="flex items-center">
          <input autoFocus value={link.href} onChange={(event) => setLink({ ...link, href: event.target.value, wrong: false })} onKeyDown={(event) => event.key === "Escape" && setLink(null)} inputMode="url" aria-label="Link" aria-invalid={link.wrong} placeholder="https://" className={`w-[190px] sm:w-[240px] h-11 px-3 text-[16px] bg-transparent outline-none placeholder:text-white/50 ${link.wrong ? "text-[#ff8a80]" : ""}`} />
          <button className={`${button} font-medium`}>{link.had && !link.href.trim() ? "Remove" : "Done"}</button>
        </form>
      ) : (
        <>
          {FORMATS.formatBold.includes(block.type) && <button onMouseDown={stay} onClick={() => document.execCommand("bold")} aria-label="Bold" className={`${button} font-bold`}>B</button>}
          {FORMATS.formatItalic.includes(block.type) && <button onMouseDown={stay} onClick={() => document.execCommand("italic")} aria-label="Italic" className={`${button} italic font-serif`}>I</button>}
          {typing && block.type !== "button" && <button onMouseDown={stay} onClick={startLink} className={button}>{link?.hint || "Link"}</button>}
          {typing && block.type !== "button" && <button onMouseDown={stay} onClick={addName} title="Each person's first name goes here. Anyone without one just isn't named." className={button}>Name</button>}
          <span className="hidden lg:flex items-center">
            {typing && block.type !== "button" && <span className="mx-1 w-px h-5 bg-white/30" />}
            <button onClick={onCopy} className={button}>Copy</button>
            <button onClick={onDelete} className={`${button} text-[#ff8a80]`}>Delete</button>
          </span>
        </>
      )}
    </div>
  );
}

const Tile = ({ type, onPick, onGrab }) => {
  const { name, icon: Icon } = KINDS[type];
  return (
    <button type="button" onPointerDown={onGrab} onClick={onPick} onDragStart={(event) => event.preventDefault()} className="h-[78px] flex flex-col items-center justify-center gap-2 rounded-xl border border-apple-border bg-apple-card text-[13px] font-medium select-none lg:cursor-grab hover:border-apple-blue transition-colors">
      <Icon aria-hidden="true" className="w-[22px] h-[22px]" strokeWidth={1.7} />{name}
    </button>
  );
};

/**
 * The newsletter, designed on the page itself. `issue` is { subject, preview,
 * blocks }, and `onChange` takes a new one, with a name for changes that undo
 * together.
 */
export default function Designer({ issue, usual, posts, last, size, busy, onChange, onBegin }) {
  const [chosen, setChosen] = useState(null);
  const [drag, setDrag] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [said, setSaid] = useState("");
  const now = useRef(issue);
  now.current = issue;
  const canvas = useRef(null);
  const view = useRef(null);
  const dragged = useRef(false);
  const gallery = useRef(null);
  const year = useMemo(() => months(posts), [posts]);
  const block = issue.blocks.find(({ id }) => id === chosen);
  const fresh = (type, more) => newBlock(type, { blocks: now.current.blocks, posts }, { ...(DARK[now.current.theme] && { ground: "deep" }), ...more });

  const set = (blocks, name) => onChange({ ...now.current, blocks }, name);
  const change = (id, part, name) => set(now.current.blocks.map((one) => (one.id === id ? { ...one, ...part } : one)), name);
  const words = useRef((id, next) => change(id, { words: next }, `words ${id}`)).current;
  const place = (one, at) => {
    const blocks = [...now.current.blocks];
    blocks.splice(at, 0, one);
    set(blocks);
    setChosen(one.id);
    setTimeout(() => canvas.current?.querySelector(`[data-block="${one.id}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 60);
  };
  const add = (type) => {
    const at = now.current.blocks.findIndex(({ id }) => id === chosen);
    place(fresh(type), at < 0 ? now.current.blocks.length : at + 1);
    setSheet(["picture", "post", "posts", "cards"].includes(type) ? "style" : null);
  };
  const move = (id, to) => {
    const { blocks } = now.current;
    const from = blocks.findIndex((one) => one.id === id);
    if (from < 0 || to < 0 || to >= blocks.length || to === from) return;
    const next = [...blocks];
    next.splice(to, 0, ...next.splice(from, 1));
    set(next);
    setSaid(`Moved to ${to + 1} of ${blocks.length}`);
  };
  const shift = (by) => move(chosen, now.current.blocks.findIndex(({ id }) => id === chosen) + by);
  const remove = () => {
    set(now.current.blocks.filter(({ id }) => id !== chosen));
    setChosen(null);
    setSheet(null);
  };
  const copy = () => place(copyOf(block), issue.blocks.indexOf(block) + 1);

  // Where something let go of at this height would land. null is off the page.
  const landing = (x, y) => {
    const page = canvas.current.getBoundingClientRect();
    const pane = view.current.getBoundingClientRect();
    if (x < page.left - 60 || x > page.right + 20 || y < pane.top || y > pane.bottom) return null;
    const rows = [...canvas.current.querySelectorAll("[data-block]")];
    const at = rows.findIndex((row) => {
      const { top, height } = row.getBoundingClientRect();
      return y < top + height / 2;
    });
    return at < 0 ? rows.length : at;
  };
  // Dragging works the same with a mouse, a trackpad, a pen or a finger.
  const grab = (event, what) => {
    if (event.button || event.pointerType === "touch" && window.innerWidth < 1024) return;
    const from = { x: event.clientX, y: event.clientY };
    let point = null;
    let frame = 0;
    dragged.current = false;
    const scroll = () => {
      const pane = view.current.getBoundingClientRect();
      const edge = point.y < pane.top + 70 ? -1 : point.y > pane.bottom - 70 ? 1 : 0;
      if (edge && point.x > pane.left && point.x < pane.right) {
        view.current.scrollTop += edge * 11;
        setDrag({ ...what, ...point, at: landing(point.x, point.y) });
      }
      frame = requestAnimationFrame(scroll);
    };
    const moved = (next) => {
      if (!point && Math.hypot(next.clientX - from.x, next.clientY - from.y) < 5) return;
      next.preventDefault();
      if (!point) {
        dragged.current = true;
        window.getSelection()?.removeAllRanges();
        frame = requestAnimationFrame(scroll);
      }
      point = { x: next.clientX, y: next.clientY };
      setDrag({ ...what, ...point, at: landing(point.x, point.y) });
    };
    const stop = (end) => {
      if (end.type === "keydown" && end.key !== "Escape") return;
      cancelAnimationFrame(frame);
      for (const [name, handle] of handles) window.removeEventListener(name, handle);
      setDrag(null);
      setTimeout(() => (dragged.current = false), 0);
      const at = point && end.type === "pointerup" ? landing(end.clientX, end.clientY) : null;
      if (at === null) return;
      if (what.type) return place(fresh(what.type), at);
      const old = now.current.blocks.findIndex(({ id }) => id === what.id);
      move(what.id, at > old ? at - 1 : at);
    };
    const handles = [["pointermove", moved], ["pointerup", stop], ["pointercancel", stop], ["keydown", stop]];
    for (const [name, handle] of handles) window.addEventListener(name, handle, { passive: false });
  };

  // Pictures can be dropped in from the desktop.
  const [over, setOver] = useState(null);
  const files = (event) => [...event.dataTransfer.types].includes("Files");
  const dropFiles = async (event) => {
    if (!files(event)) return;
    event.preventDefault();
    let at = landing(event.clientX, event.clientY) ?? now.current.blocks.length;
    setOver(null);
    for (const file of [...event.dataTransfer.files].slice(0, 4)) {
      const src = await readPicture(file);
      if (src) place(fresh("picture", { src }), at++);
      else setSaid(`${file.name} couldn't be opened. Try a JPEG or PNG.`);
    }
  };

  const keys = (event) => {
    if (!block || event.target.closest("[data-edit], input, [role=toolbar]")) return;
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      remove();
    }
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      shift(event.key === "ArrowUp" ? -1 : 1);
    }
  };
  const begin = (next) => {
    onChange(next);
    onBegin();
    setChosen(null);
    setSheet(null);
    view.current.scrollTop = 0;
  };
  const again = last && { ...last, blocks: last.blocks.map(copyOf) };
  // An open panel on a phone mustn't cover what it changes.
  useEffect(() => {
    if (sheet && chosen) canvas.current.querySelector(`[data-block="${chosen}"]`)?.scrollIntoView({ block: "center" });
  }, [sheet]);
  const at = drag ? drag.at : over;
  const Landing = () => (
    <div aria-hidden="true" className="relative h-0 z-20"><div className="absolute inset-x-2 -top-[3px] h-1.5 rounded-full bg-[#0066cc]"><span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 px-3.5 py-1.5 rounded-full bg-[#0066cc] text-white text-[13px] font-medium whitespace-nowrap">Drop here</span></div></div>
  );
  const tiles = (drags) => Object.keys(KINDS).map((type) => (
    <Tile key={type} type={type} onPick={() => !dragged.current && add(type)} onGrab={drags ? (event) => grab(event, { type }) : undefined} />
  ));
  const today = year[new Date().getMonth()];
  const starts = (
    <>
    <button type="button" onClick={() => gallery.current.open()} className="group relative mb-3 block w-full overflow-hidden rounded-xl text-left text-white">
      <img src={today.picture} alt="" className="block w-full aspect-[2/1] object-cover group-hover:scale-[1.03] transition-transform duration-500" />
      <span className="block px-3.5 py-2.5 text-[14.5px] font-medium bg-[#1d1d1f]">See all 12 months</span>
    </button>
    <ul>
      {Object.values(STARTS).map(({ name, make }) => <li key={name} className="border-t border-apple-border"><button type="button" onClick={() => begin(make(posts))} className="w-full min-h-[46px] text-left text-[15px] hover:text-apple-blue">{name}</button></li>)}
      <li className="border-t border-apple-border"><button type="button" disabled={!again} onClick={() => begin(again)} className="w-full min-h-[46px] text-left text-[15px] enabled:hover:text-apple-blue disabled:opacity-40">Last newsletter</button></li>
    </ul>
    </>
  );
  const inbox = <Inbox issue={issue} usual={usual} onChange={(part) => onChange({ ...now.current, ...part }, `inbox ${Object.keys(part)}`)} />;
  const style = block && <Style block={block} posts={posts} theme={issue.theme} onChange={(part) => change(block.id, part, `style ${block.id} ${Object.keys(part)}`)} />;
  const small = "min-h-[46px] px-2 flex items-center justify-center gap-1.5 text-[15px] font-medium disabled:opacity-35";

  return (
    // Can't be changed while it is going out, or some would get a different one.
    <main inert={busy ? "" : undefined} className={`flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[236px_minmax(0,1fr)_286px] ${drag ? "cursor-grabbing select-none" : ""}`}>
      <style>{phoneRules}</style>
      <p role="status" className="sr-only">{said}</p>
      <aside aria-label="Blocks" className="hidden lg:block overflow-y-auto px-[18px] py-6 border-r border-apple-border">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em]">Add a block</h2>
        <p className="mt-1 text-[13.5px] text-apple-subtext">Drag one in, or press it.</p>
        <div className="mt-4 grid grid-cols-2 gap-2.5">{tiles(true)}</div>
        <h2 className="mt-8 mb-3 text-[17px] font-semibold tracking-[-0.01em]">Start from</h2>
        {starts}
      </aside>

      <div
        ref={view}
        onKeyDown={keys}
        onPointerDown={(event) => !event.target.closest("[data-block]") && setChosen(null)}
        onDragOver={(event) => { if (files(event)) { event.preventDefault(); setOver(landing(event.clientX, event.clientY)); } }}
        onDragLeave={(event) => !event.currentTarget.contains(event.relatedTarget) && setOver(null)}
        onDrop={dropFiles}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-[#e8e8ed]"
      >
        <div className="px-3 lg:px-12 pt-5 lg:pt-9 pb-24">
          {/* The same rows as the email itself (build/issue.js). */}
          <div ref={canvas} className={`newsletter-page mx-auto bg-white text-[#1d1d1f] shadow-[0_6px_30px_rgb(0_0_0/0.1)] ${size === "phone" ? "as-phone max-w-[366px]" : "max-w-[640px]"}`}>
            <div dangerouslySetInnerHTML={{ __html: table(topRow(undefined, issue.theme)) }} />
            {issue.blocks.map((one, index) => (
              <React.Fragment key={one.id}>
                {at === index && <Landing />}
                <div data-block={one.id} onPointerDown={() => setChosen(one.id)} onFocus={() => setChosen(one.id)} className={`group relative ${drag?.id === one.id ? "opacity-35" : ""}`}>
                  <Drawn block={one} posts={posts} theme={issue.theme} {...around(issue.blocks, index)} onWords={words} />
                  <div aria-hidden="true" className={`absolute inset-x-1 inset-y-0 rounded-md border-2 pointer-events-none ${one.id === chosen ? "border-[#0066cc] shadow-[0_0_0_1px_#fff]" : "border-transparent group-hover:border-[#0066cc]/30"}`} />
                  <button type="button" onPointerDown={(event) => { event.stopPropagation(); setChosen(one.id); grab(event, { id: one.id }); }} aria-label={`Move ${kindOf(one).name.toLowerCase()}, ${index + 1} of ${issue.blocks.length}. Use the up and down arrow keys.`} className={`hidden lg:grid absolute -left-9 top-2 w-7 h-10 place-items-center rounded-lg bg-[#0066cc] text-white touch-none cursor-grab focus-visible:opacity-100 ${one.id === chosen ? "" : "opacity-0 group-hover:opacity-100"}`}><GripVertical className="w-[18px] h-[18px]" /></button>
                  {one.id === chosen && !drag && <Tools block={one} onCopy={copy} onDelete={remove} onLinked={(id, next) => change(id, { words: next })} />}
                </div>
              </React.Fragment>
            ))}
            {at === issue.blocks.length && <Landing />}
            {!issue.blocks.length && <p className="px-10 py-20 text-center text-[17px] text-[#6e6e73]">Add a block to begin.</p>}
            <div title="Always at the end: the way to your office, and what the law asks for" dangerouslySetInnerHTML={{ __html: fixedEnd }} onClick={(event) => event.preventDefault()} />
          </div>
        </div>
      </div>

      <aside aria-label="Style" className="hidden lg:block overflow-y-auto px-5 py-6 border-l border-apple-border">
        {style || <p className="text-[15px] leading-normal text-apple-subtext">Press any part of the newsletter to change how it looks.</p>}
        <div className="mt-7 pt-6 border-t border-apple-border">{inbox}</div>
      </aside>

      <div className="lg:hidden flex-none relative z-10 bg-apple-card border-t border-apple-border pb-[env(safe-area-inset-bottom)]">
        {sheet && (
          <div className="max-h-[46dvh] overflow-y-auto px-4 pt-5 pb-4 border-b border-apple-border">
            {sheet === "add" && <><div className="grid grid-cols-4 gap-2">{tiles(false)}</div><h2 className="mt-6 mb-2 text-[16px] font-semibold">Start from</h2>{starts}</>}
            {sheet === "style" && style}
            {sheet === "inbox" && inbox}
          </div>
        )}
        <div className="flex justify-between px-2">
          <button type="button" onClick={() => setSheet(sheet === "add" ? null : "add")} aria-expanded={sheet === "add"} className={`${small} text-apple-blue`}><Plus className="w-5 h-5" />Add</button>
          {block ? (
            <>
              <button type="button" onClick={() => setSheet(sheet === "style" ? null : "style")} aria-expanded={sheet === "style"} className={small}>Style</button>
              <button type="button" onClick={() => shift(-1)} disabled={issue.blocks[0] === block} aria-label="Move up" className={`${small} min-w-[44px]`}><ArrowUp className="w-5 h-5" /></button>
              <button type="button" onClick={() => shift(1)} disabled={issue.blocks.at(-1) === block} aria-label="Move down" className={`${small} min-w-[44px]`}><ArrowDown className="w-5 h-5" /></button>
              <button type="button" onClick={copy} className={small}>Copy</button>
              <button type="button" onClick={remove} className={`${small} text-[#c5221f] dark:text-[#ff6b63]`}>Delete</button>
            </>
          ) : (
            <button type="button" onClick={() => setSheet(sheet === "inbox" ? null : "inbox")} aria-expanded={sheet === "inbox"} className={small}>Subject</button>
          )}
        </div>
      </div>

      <Gallery ref={gallery} months={year} posts={posts} onUse={begin} />

      {drag && (() => {
        const { name, icon: Icon } = drag.type ? KINDS[drag.type] : kindOf(issue.blocks.find(({ id }) => id === drag.id));
        return <div aria-hidden="true" style={{ left: drag.x, top: drag.y }} className="fixed z-50 w-[112px] h-[78px] translate-x-3 translate-y-4 -rotate-3 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-[#0066cc] bg-apple-card text-[13px] font-medium shadow-[0_16px_40px_rgb(0_0_0/0.28)] pointer-events-none"><Icon className="w-[22px] h-[22px]" strokeWidth={1.7} />{name}</div>;
      })()}
    </main>
  );
}
