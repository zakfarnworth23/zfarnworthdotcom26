import React, { useRef, useState } from "react";
import { GROUNDS } from "../../build/issue.js";
import { plain } from "../letter/Shell.jsx";
import { KINDS } from "./blocks.js";
import { readPicture } from "./pictures.js";

const label = "block text-[13px] font-semibold text-apple-subtext";
const field = "mt-1.5 w-full min-h-[44px] px-3.5 py-2 rounded-[10px] text-[15px] font-normal text-apple-text bg-apple-bg border border-apple-border outline-none focus:border-apple-blue";

const Choice = ({ name, options, value, onChange }) => (
  <div role="group" aria-label={name}>
    <span className={label}>{name}</span>
    <div className="mt-1.5 flex gap-0.5 p-1 rounded-full bg-black/[0.07] dark:bg-white/[0.12]">
      {Object.entries(options).map(([key, text]) => (
        <button key={key} type="button" onClick={() => onChange(key)} aria-pressed={value === key} className={`flex-1 px-2 min-h-[36px] rounded-full text-[14px] font-medium transition-colors ${value === key ? "bg-white text-[#1d1d1f] shadow-[0_1px_3px_rgb(0_0_0/0.16)]" : "text-apple-subtext hover:text-apple-text"}`}>{text}</button>
      ))}
    </div>
  </div>
);

const Typed = ({ name, value, onChange, hint, ...rest }) => (
  <label className={label}>
    {name}
    <input value={value || ""} onChange={(event) => onChange(event.target.value)} className={field} {...rest} />
    {hint && <span className="mt-1.5 block text-[13px] font-normal">{hint}</span>}
  </label>
);

const Pick = ({ name, posts, value, onChange }) => (
  <label className={label}>
    {name}
    <select value={value || ""} onChange={(event) => onChange(event.target.value)} className={field}>
      {!posts.some(({ url }) => url === value) && <option value="">Choose a post</option>}
      {posts.map((post) => <option key={post.url} value={post.url}>{post.title}</option>)}
    </select>
  </label>
);

function Picture({ block, posts, onChange }) {
  const file = useRef(null);
  const [problem, setProblem] = useState("");
  const choose = async (event) => {
    const [chosen] = event.target.files;
    event.target.value = "";
    if (!chosen) return;
    setProblem("");
    const src = await readPicture(chosen);
    if (src) onChange({ src });
    else setProblem("That file couldn't be opened. Try a JPEG or PNG.");
  };
  const ready = posts.filter((post, at) => post.image && posts.findIndex(({ image }) => image === post.image) === at);
  return (
    <>
      <div>
        <button type="button" onClick={() => file.current.click()} className={`${plain} w-full min-h-[44px] text-[15px]`}>{block.src ? "Choose another picture" : "Choose a picture"}</button>
        <input ref={file} type="file" accept="image/*" onChange={choose} className="hidden" />
        {problem && <p role="alert" className="mt-2 text-[14px] text-[#c5221f] dark:text-[#ff6b63]">{problem}</p>}
      </div>
      {ready.length > 0 && (
        <div role="group" aria-label="Or one from your website">
          <span className={label}>Or one from your website</span>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {ready.slice(0, 9).map((post) => (
              <button key={post.image} type="button" onClick={() => onChange({ src: post.image, alt: post.alt || "" })} aria-label={`Picture from ${post.title}`} aria-pressed={block.src === post.image} className="aspect-[4/3] overflow-hidden rounded-lg outline-offset-2 aria-pressed:outline aria-pressed:outline-2 aria-pressed:outline-apple-blue">
                <img src={post.image} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
      <Typed name="Describe it" value={block.alt} onChange={(alt) => onChange({ alt })} maxLength={300} hint="Read out to people who can't see it, and shown while pictures are off." />
      <Choice name="Width" options={{ no: "Normal", yes: "Edge to edge" }} value={block.wide ? "yes" : "no"} onChange={(value) => onChange({ wide: value === "yes" })} />
      <Typed name="Link, if you want one" value={block.href} onChange={(href) => onChange({ href })} inputMode="url" placeholder="https://" />
    </>
  );
}

/** How the chosen block looks. */
export default function Style({ block, posts, onChange }) {
  const { type } = block;
  return (
    <div className="space-y-5">
      <h2 className="text-[17px] font-semibold tracking-[-0.01em]">{KINDS[type].name}</h2>
      {type === "picture" && <Picture key={block.id} {...{ block, posts, onChange }} />}
      {type === "post" && (
        <>
          <Pick name="Which post" posts={posts} value={block.url} onChange={(url) => onChange({ url })} />
          <Choice name="Picture" options={{ large: "Large", side: "At the side" }} value={block.look} onChange={(look) => onChange({ look })} />
        </>
      )}
      {type === "posts" && [0, 1].map((at) => (
        <Pick key={at} name={at ? "On the right" : "On the left"} posts={posts} value={block.urls[at]} onChange={(url) => onChange({ urls: at ? [block.urls[0], url] : [url, block.urls[1]] })} />
      ))}
      {type === "button" && <Typed name="Where it goes" value={block.href} onChange={(href) => onChange({ href })} inputMode="url" placeholder="https://" />}
      {type === "quote" && <Typed name="Who said it" value={block.by} onChange={(by) => onChange({ by })} maxLength={120} />}
      {["heading", "text", "quote"].includes(type) && <Choice name="Size" options={{ small: "Small", normal: "Normal", large: "Large" }} value={block.size || "normal"} onChange={(size) => onChange({ size })} />}
      {["heading", "text", "quote", "button"].includes(type) && <Choice name="Line up" options={{ left: "Left", center: "Centre" }} value={block.align} onChange={(align) => onChange({ align })} />}
      {!(type === "picture" && block.wide) && (
        <div role="group" aria-label="Background">
          <span className={label}>Background</span>
          <div className="mt-2.5 flex gap-3">
            {Object.entries(GROUNDS).map(([name, colour]) => (
              <button key={name} type="button" onClick={() => onChange({ ground: name })} aria-label={name} aria-pressed={block.ground === name} style={{ background: colour }} className="w-10 h-10 rounded-full border border-black/15 dark:border-white/30 outline-offset-2 aria-pressed:outline aria-pressed:outline-2 aria-pressed:outline-apple-blue" />
            ))}
          </div>
        </div>
      )}
      <Choice name="Space underneath" options={{ less: "Less", normal: "Normal", more: "More" }} value={block.space} onChange={(space) => onChange({ space })} />
    </div>
  );
}

/** What people see in their inbox. `usual` is the subject used if none is typed. */
export const Inbox = ({ issue, usual, onChange }) => (
  <div className="space-y-5">
    <Typed name="Subject of the email" value={issue.subject} onChange={(subject) => onChange({ subject })} maxLength={150} placeholder={usual} />
    <Typed name="Line shown beside it" value={issue.preview} onChange={(preview) => onChange({ preview })} maxLength={150} hint="What people see in their inbox before they open it." />
  </div>
);
