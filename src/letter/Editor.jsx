import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AlignLeft, ArrowDown, ArrowUp, GripVertical, Heading, Image, List, Minus, Plus, Quote, Undo2, X } from "lucide-react";
import { readPicture } from "../office/pictures.js";
import { useDrag } from "../office/useDrag.js";
import { hasWords, newBlock } from "./blocks.js";
import { ADDRESS, HEADS } from "./layout.js";

const KINDS = {
  text: { name: "Text", icon: AlignLeft, hint: "Write here", look: "text-[17px] lg:text-[16px] leading-[1.6]" },
  heading: { name: "Heading", icon: Heading, hint: "A heading", look: "text-[21px] lg:text-[20px] leading-[1.35] font-semibold" },
  picture: { name: "Picture", icon: Image },
  list: { name: "List", icon: List, hint: "One on each line", look: "text-[17px] lg:text-[16px] leading-[1.6]" },
  quote: { name: "Quote", icon: Quote, hint: "Their words, or yours", look: "text-[19px] lg:text-[18px] leading-[1.5] text-[#424245]" },
  line: { name: "Line", icon: Minus },
};

/** The logo for a letterhead, in words that can be resized. */
const Mark = ({ head, className }) => {
  const { logo } = HEADS[head];
  return (
    <svg viewBox={`0 0 ${logo.width} ${logo.height}`} role="img" aria-label={head === "office" ? "Office of Zak Farnworth" : "Zak Farnworth"} style={{ aspectRatio: `${logo.width} / ${logo.height}` }} className={`block ${className}`}>
      <rect width={logo.bar.width} height={logo.height} fill={logo.bar.colour} />
      <path transform={`translate(${-(logo.along || 0)} 0)`} d={logo.words} fill="#000" />
    </svg>
  );
};

/** A picture as a letter keeps it: small enough to send, with its size. */
async function pictureFrom(file) {
  const src = await readPicture(file);
  if (!src) return null;
  const image = new window.Image();
  image.src = src;
  await image.decode();
  return { src, size: { width: image.naturalWidth, height: image.naturalHeight } };
}

// A box that is as tall as its words. Lists are numbered off by their lines.
function Words({ block, onChange, onKeyDown }) {
  const box = useRef(null);
  const { hint, look, name } = KINDS[block.type];
  const fit = () => {
    const element = box.current;
    if (!element) return;
    element.style.height = "0px";
    element.style.height = `${element.scrollHeight}px`;
  };
  useLayoutEffect(fit, [block.text, block.type]);
  useEffect(() => {
    let width = box.current.clientWidth;
    const watch = new ResizeObserver(() => box.current && box.current.clientWidth !== width && ((width = box.current.clientWidth), fit()));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  return (
    <div className={`relative ${block.type === "quote" ? "pl-5 border-l-4 border-[#2f89c3]" : ""}`}>
      {block.type === "list" && (
        // The same words, unseen, so that each dot stays beside its own line.
        <div aria-hidden="true" className={`absolute inset-0 ${look} pointer-events-none`}>
          {(block.text || " ").split("\n").map((line, i) => (
            <div key={i} className="relative pl-6 min-h-[1.6em] whitespace-pre-wrap break-words text-transparent">
              <span className="absolute left-1 text-[#2f89c3] font-bold">•</span>{line}
            </div>
          ))}
        </div>
      )}
      <textarea ref={box} rows={1} data-words aria-label={name} value={block.text} placeholder={hint} onChange={onChange} onKeyDown={onKeyDown} spellCheck className={`block w-full p-0 bg-transparent outline-none resize-none overflow-hidden whitespace-pre-wrap break-words placeholder:text-[#86868b] ${block.type === "list" ? "pl-6" : ""} ${look}`} />
    </div>
  );
}

const Tile = ({ type, onPick, onGrab }) => {
  const { name, icon: Icon } = KINDS[type];
  return (
    <button type="button" onPointerDown={onGrab} onClick={onPick} onDragStart={(event) => event.preventDefault()} className="h-[70px] flex flex-col items-center justify-center gap-1.5 rounded-xl border border-apple-border bg-apple-card text-[13px] font-medium select-none lg:cursor-grab hover:border-apple-blue transition-colors">
      <Icon aria-hidden="true" className="w-[21px] h-[21px]" strokeWidth={1.7} />{name}
    </button>
  );
};

/**
 * A letter, written on the page itself. `onChange(blocks, name)` is given a name for
 * changes that undo together. `address` and `signing` are what goes above and below.
 */
export default function Editor({ blocks, head, onHead, onChange, onUndo, starts, address, signing, children }) {
  const [chosen, setChosen] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [said, setSaid] = useState("");
  const now = useRef(blocks);
  now.current = blocks;
  const page = useRef(null);
  const view = useRef(null);
  const file = useRef(null);
  const wanted = useRef(null);
  const block = blocks.find(({ id }) => id === chosen);

  const set = (next, name) => {
    now.current = next;
    onChange(next, name);
  };
  const change = (id, part, name) => set(now.current.map((one) => (one.id === id ? { ...one, ...part } : one)), name);
  const boxOf = (id) => page.current?.querySelector(`[data-block="${id}"] [data-words]`);
  // Puts the cursor in a block once it is on the page.
  const focus = (id, at) => {
    wanted.current = { id, at };
  };
  useLayoutEffect(() => {
    const box = wanted.current && boxOf(wanted.current.id);
    if (!box) return;
    const at = wanted.current.at ?? box.value.length;
    wanted.current = null;
    box.focus();
    box.setSelectionRange(at, at);
  });

  const place = (one, at) => {
    const next = [...now.current];
    next.splice(at, 0, one);
    set(next);
    setChosen(one.id);
    if (hasWords(one.type)) focus(one.id);
  };
  const askForPicture = () => file.current.click();
  const add = (type, at) => {
    const from = now.current.findIndex(({ id }) => id === chosen);
    // Before the words that sign it off, unless something else is chosen.
    const where = at ?? (from >= 0 ? from + 1 : Math.max(0, now.current.length - 1));
    const one = newBlock(type);
    place(one, where);
    setSheet(null);
    if (type === "picture") askForPicture();
  };
  const move = (id, to) => {
    const from = now.current.findIndex((one) => one.id === id);
    if (from < 0 || to < 0 || to >= now.current.length || to === from) return;
    const next = [...now.current];
    next.splice(to, 0, ...next.splice(from, 1));
    set(next);
    setSaid(`Moved to ${to + 1} of ${next.length}`);
  };
  const shift = (by) => move(chosen, now.current.findIndex(({ id }) => id === chosen) + by);
  const remove = () => {
    const next = now.current.filter(({ id }) => id !== chosen);
    set(next.length ? next : [newBlock("text")]);
    setChosen(null);
  };
  const { drag, dragged, grab, landing } = useDrag({
    view,
    page,
    onDrop: (what, at) => {
      if (what.type) return add(what.type, at);
      const old = now.current.findIndex(({ id }) => id === what.id);
      move(what.id, at > old ? at - 1 : at);
    },
  });

  // An empty line starts a new block, so that paragraphs can be moved about.
  const type = (one, event) => {
    const { value, selectionStart: at } = event.target;
    if (one.type !== "text" || !/\n{2,}/.test(value)) return change(one.id, { text: value }, `words ${one.id}`);
    const before = value.slice(0, at).split(/\n{2,}/);
    const parts = value.split(/\n{2,}/).map((text, i) => (i ? newBlock("text", { text }) : { ...one, text }));
    const where = now.current.findIndex(({ id }) => id === one.id);
    const next = [...now.current];
    next.splice(where, 1, ...parts);
    set(next);
    const into = parts[Math.min(before.length, parts.length) - 1];
    setChosen(into.id);
    focus(into.id, before.at(-1).length);
  };
  const keys = (one, event) => {
    const box = event.target;
    const [start, end] = [box.selectionStart, box.selectionEnd];
    const where = now.current.findIndex(({ id }) => id === one.id);
    const around = (by) => {
      for (let i = where + by; now.current[i]; i += by) if (hasWords(now.current[i].type)) return now.current[i];
      return null;
    };
    if (event.key === "Backspace" && !start && !end) {
      const last = now.current[where - 1];
      if (!one.text && now.current.length > 1) {
        event.preventDefault();
        const to = around(-1) || around(1);
        set(now.current.filter(({ id }) => id !== one.id));
        if (to) {
          setChosen(to.id);
          focus(to.id, to === around(-1) ? undefined : 0);
        }
      } else if (one.type !== "text") {
        event.preventDefault();
        change(one.id, { type: "text" });
        focus(one.id, 0);
      } else if (last && hasWords(last.type)) {
        event.preventDefault();
        set(now.current.filter(({ id }) => id !== one.id).map((each) => (each.id === last.id ? { ...each, text: last.text + one.text } : each)));
        setChosen(last.id);
        focus(last.id, last.text.length);
      }
    }
    if (event.key === "Enter" && (one.type === "heading" || (one.type === "list" && start === one.text.length && /(^|\n)$/.test(one.text)))) {
      event.preventDefault();
      const rest = one.type === "heading" ? one.text.slice(end) : "";
      const next = newBlock("text", { text: rest });
      const kept = { ...one, text: one.type === "heading" ? one.text.slice(0, start) : one.text.replace(/\n$/, "") };
      set(now.current.flatMap((each) => (each.id === one.id ? (kept.text ? [kept, next] : [next]) : each)));
      setChosen(next.id);
      focus(next.id, 0);
    }
    const to = start !== end || event.shiftKey ? null : (event.key === "ArrowUp" || event.key === "ArrowLeft") && !start ? around(-1) : (event.key === "ArrowDown" || event.key === "ArrowRight") && start === box.value.length ? around(1) : null;
    if (to) {
      event.preventDefault();
      const back = event.key === "ArrowUp" || event.key === "ArrowLeft";
      setChosen(to.id);
      const next = boxOf(to.id);
      next.focus();
      next.setSelectionRange(back ? to.text.length : 0, back ? to.text.length : 0);
    }
  };
  const moveKeys = (event) => {
    if (event.target.closest("textarea, input")) return;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      shift(event.key === "ArrowUp" ? -1 : 1);
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      remove();
    }
  };

  const choosePicture = async (event) => {
    const [one] = event.target.files;
    event.target.value = "";
    if (!one) return;
    const picture = await pictureFrom(one);
    if (picture) change(chosen, picture);
    setSaid(picture ? "" : "That file couldn't be opened. Try a JPEG or PNG.");
  };
  const [over, setOver] = useState(null);
  const files = (event) => [...event.dataTransfer.types].includes("Files");
  const dropFiles = async (event) => {
    if (!files(event)) return;
    event.preventDefault();
    let at = landing(event.clientX, event.clientY) ?? now.current.length;
    setOver(null);
    for (const one of [...event.dataTransfer.files].slice(0, 4)) {
      const picture = await pictureFrom(one);
      if (picture) place(newBlock("picture", picture), at++);
      else setSaid(`${one.name} couldn't be opened. Try a JPEG or PNG.`);
    }
  };

  const at = drag ? drag.at : over;
  const Landing = () => (
    <div aria-hidden="true" className="relative h-0 z-20"><div className="absolute -inset-x-2 -top-0.5 h-1 rounded-full bg-[#0066cc]"><span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded-full bg-[#0066cc] text-white text-[12.5px] font-medium whitespace-nowrap">Drop here</span></div></div>
  );
  const tiles = (drags) => Object.keys(KINDS).map((type) => <Tile key={type} type={type} onPick={() => !dragged.current && add(type)} onGrab={drags ? (event) => grab(event, { type }) : undefined} />);
  const heads = (
    <div role="group" aria-label="Letterhead" className="grid grid-cols-2 gap-3">
      {Object.entries(HEADS).map(([key, { name }]) => (
        <button key={key} type="button" onClick={() => onHead(key)} aria-pressed={head === key} className="group text-[13.5px] font-medium">
          <span aria-hidden="true" className={`block aspect-[1.25] overflow-hidden p-3 rounded-[10px] bg-white border border-apple-border outline-offset-2 group-aria-[pressed=true]:outline group-aria-[pressed=true]:outline-[2.5px] group-aria-[pressed=true]:outline-[#0066cc]`}>
            <Mark head={key} className={key === "office" ? "w-full" : "w-[63%]"} />
            <span className="block mt-2 h-[1.5px] bg-[#2f89c3]" />
            {["100%", "100%", "60%"].map((width, i) => <span key={i} style={{ width }} className="block mt-2 h-1 rounded-full bg-[#e3e3e8]" />)}
          </span>
          <span className="block mt-2">{name}</span>
        </button>
      ))}
    </div>
  );
  const title = "text-[17px] font-semibold tracking-[-0.01em]";
  const small = "min-h-[46px] px-2 flex items-center justify-center gap-1.5 text-[15px] font-medium disabled:opacity-35";

  return (
    <main className={`flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[286px_minmax(0,1fr)] ${drag ? "cursor-grabbing select-none" : ""}`}>
      <p role="status" className="sr-only">{said}</p>
      <input ref={file} type="file" accept="image/*" onChange={choosePicture} className="hidden" />
      <aside aria-label="Your letter" className="hidden lg:block overflow-y-auto px-5 py-6 border-r border-apple-border">
        <h2 className={`${title} mb-3.5`}>Letterhead</h2>
        {heads}
        <h2 className={`${title} mt-8`}>Add to the letter</h2>
        <p className="mt-1 mb-3.5 text-[13.5px] text-apple-subtext">Drag one in, or press it.</p>
        <div className="grid grid-cols-3 gap-2">{tiles(true)}</div>
        <h2 className={`${title} mt-8 mb-3`}>Start from</h2>
        {starts(() => setChosen(null))}
      </aside>

      <div
        ref={view}
        onKeyDown={moveKeys}
        onPointerDown={(event) => !event.target.closest("[data-block]") && setChosen(null)}
        onDragOver={(event) => { if (files(event)) { event.preventDefault(); setOver(landing(event.clientX, event.clientY)); } }}
        onDragLeave={(event) => !event.currentTarget.contains(event.relatedTarget) && setOver(null)}
        onDrop={dropFiles}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-white lg:bg-[#e9e9ee] lg:dark:bg-black text-[#1d1d1f]"
      >
        <div className="lg:px-14 lg:pt-9 lg:pb-16">
          <div className="mx-auto lg:max-w-[760px] lg:min-h-[980px] px-4 sm:px-8 lg:px-[78px] pt-5 lg:pt-[62px] pb-8 lg:pb-14 bg-white lg:shadow-[0_8px_36px_rgb(0_0_0/0.14)]">
            <div className="pb-4 border-b-2 border-[#2f89c3] flex items-center justify-between gap-4">
              <Mark head={head} className={head === "office" ? "w-[220px] lg:w-[330px]" : "w-[138px] lg:w-[207px]"} />
              <p className="hidden sm:block text-right text-[11.5px] leading-[1.6] text-[#6e6e73]">{ADDRESS}<br />www.farnworth.org.uk</p>
            </div>
            <div className="mt-4 lg:mt-7">{address}</div>
            <div ref={page} className="mt-5 lg:mt-7">
              {blocks.map((one, index) => {
                const { name } = KINDS[one.type];
                const on = one.id === chosen;
                return (
                  <React.Fragment key={one.id}>
                    {at === index && <Landing />}
                    <div data-block={one.id} onPointerDown={() => setChosen(one.id)} onFocus={() => setChosen(one.id)} className={`group relative py-[7px] ${drag?.id === one.id ? "opacity-35" : ""}`}>
                      <div aria-hidden="true" className={`absolute -inset-x-2.5 inset-y-0 rounded-md pointer-events-none ring-inset ${on ? (hasWords(one.type) ? "lg:bg-[#0066cc]/[0.05]" : "ring-2 ring-[#0066cc]") : "lg:group-hover:bg-black/[0.03]"}`} />
                      <button type="button" onPointerDown={(event) => { event.stopPropagation(); setChosen(one.id); grab(event, { id: one.id }); }} aria-label={`Move ${name.toLowerCase()}, ${index + 1} of ${blocks.length}. Use the up and down arrow keys.`} className={`hidden lg:grid absolute -left-11 top-1 w-7 h-9 place-items-center rounded-lg touch-none cursor-grab focus-visible:opacity-100 ${on ? "bg-[#0066cc] text-white" : "text-[#86868b] opacity-0 group-hover:opacity-100"}`}><GripVertical className="w-[18px] h-[18px]" /></button>
                      {on && !drag && (
                        <button type="button" onClick={remove} aria-label={`Delete ${name.toLowerCase()}`} className="hidden lg:grid absolute -right-11 top-1 w-9 h-9 place-items-center rounded-lg text-[#6e6e73] hover:text-[#c5221f] hover:bg-black/[0.05]"><X className="w-[18px] h-[18px]" /></button>
                      )}
                      <div className="relative">
                        {hasWords(one.type) && <Words block={one} onChange={(event) => type(one, event)} onKeyDown={(event) => keys(one, event)} />}
                        {one.type === "line" && <div className="py-2.5"><div className="h-px bg-[#c7c7cc]" /></div>}
                        {one.type === "picture" &&
                          (one.src ? (
                            <img src={one.src} alt="" draggable={false} className="block max-w-full max-h-[350px]" />
                          ) : (
                            <button type="button" onClick={() => { setChosen(one.id); askForPicture(); }} className="w-full min-h-[130px] grid place-items-center border border-dashed border-[#a1a1a6] bg-[#f5f5f7] text-[16px] font-medium text-[#0066cc]">Choose a picture</button>
                          ))}
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
              {at === blocks.length && <Landing />}
            </div>
            <div className="mt-5">{signing}</div>
            {children}
          </div>
        </div>
      </div>

      <div className="lg:hidden flex-none relative z-10 bg-apple-card border-t border-apple-border">
        {sheet && (
          <div className="max-h-[46dvh] overflow-y-auto px-4 pt-5 pb-5 border-b border-apple-border">
            {sheet === "add" ? <div className="grid grid-cols-3 gap-2">{tiles(false)}</div> : <><h2 className={`${title} mb-3`}>Letterhead</h2><div className="max-w-[320px]">{heads}</div><h2 className={`${title} mt-6 mb-2`}>Start from</h2>{starts(() => setSheet(null))}</>}
          </div>
        )}
        <div className="flex justify-between px-2">
          <button type="button" onClick={() => setSheet(sheet === "add" ? null : "add")} aria-expanded={sheet === "add"} className={`${small} text-apple-blue`}><Plus className="w-5 h-5" />Add</button>
          <button type="button" onClick={() => setSheet(sheet === "style" ? null : "style")} aria-expanded={sheet === "style"} className={small}>Templates</button>
          <button type="button" onClick={onUndo} disabled={!onUndo} aria-label="Undo" className={`${small} min-w-[44px]`}><Undo2 className="w-5 h-5" /></button>
          <button type="button" onClick={() => shift(-1)} disabled={!block || blocks[0] === block} aria-label="Move up" className={`${small} min-w-[44px]`}><ArrowUp className="w-5 h-5" /></button>
          <button type="button" onClick={() => shift(1)} disabled={!block || blocks.at(-1) === block} aria-label="Move down" className={`${small} min-w-[44px]`}><ArrowDown className="w-5 h-5" /></button>
          <button type="button" onClick={remove} disabled={!block} className={`${small} text-[#c5221f] dark:text-[#ff6b63]`}>Delete</button>
        </div>
      </div>

      {drag && (() => {
        const { name, icon: Icon } = KINDS[drag.type || blocks.find(({ id }) => id === drag.id)?.type || "text"];
        return <div aria-hidden="true" style={{ left: drag.x, top: drag.y }} className="fixed z-50 w-[104px] h-[70px] translate-x-3 translate-y-4 -rotate-3 flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-[#0066cc] bg-apple-card text-[13px] font-medium shadow-[0_16px_40px_rgb(0_0_0/0.28)] pointer-events-none"><Icon className="w-[21px] h-[21px]" strokeWidth={1.7} />{name}</div>;
      })()}
    </main>
  );
}
