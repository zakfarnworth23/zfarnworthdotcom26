import { copyOf, newBlock } from "./blocks.js";

// "{dear}" becomes the greeting. What is in [square brackets] is to be filled in.
const DEAR = "{dear}";
const say = (...parts) => [DEAR, ...parts].map((text) => newBlock("text", { text }));

/** The ones that are always there. */
export const STARTS = [
  { name: "Blank", blocks: () => say("", "Yours sincerely,") },
  {
    name: "Thank you",
    blocks: () =>
      say(
        "Thank you so much for [what they did]. It was very kind of you, and it meant a great deal to me.",
        "[Something you remember about it, or what it made possible.]",
        "I hope we can speak again soon. Until then, please accept my thanks and my very best wishes.",
        "Yours sincerely,"
      ),
  },
  {
    name: "Congratulations",
    blocks: () =>
      say(
        "I was delighted to hear about [their news]. Congratulations!",
        "I know how much work went into it, and it is thoroughly deserved. [Something you admire about what they did.]",
        "I wish you every success with what comes next.",
        "With warmest wishes,"
      ),
  },
  {
    name: "Invitation",
    blocks: () => [
      ...say("It would be a pleasure if you could join me for [the occasion]."),
      newBlock("list", { text: "When: [day, date and time]\nWhere: [place]\nWhat to bring: [anything they need]" }),
      newBlock("text", { text: "Please let me know by [date] if you can come. I do hope you can." }),
      newBlock("text", { text: "Yours sincerely," }),
    ],
  },
  {
    name: "Business",
    blocks: () => [
      DEAR,
      null,
      "I am writing about [what the letter is about].",
      "[What has happened, or what you would like them to know.]",
      "I would be grateful if you could [what you would like them to do] by [date]. If you need anything more from me, please reply to this letter.",
      "Yours sincerely,",
    ].map((text) => (text === null ? newBlock("heading", { text: "[Subject of the letter]" }) : newBlock("text", { text }))),
  },
];

/** A template's blocks, with the greeting put in. */
export const fillIn = (blocks, greeting) => blocks.map((block) => ({ ...copyOf(block), ...(block.text && { text: block.text.replace(DEAR, () => `${greeting},`) }) }));

/** Anything still in square brackets. */
export const unfinished = (words) => [...new Set(words.match(/\[[^\]\n]{2,80}\]/g) || [])];

const KEPT = "letter templates";
export function ownTemplates() {
  try {
    const kept = JSON.parse(localStorage.getItem(KEPT));
    return Array.isArray(kept) ? kept.filter((one) => one?.name && Array.isArray(one.blocks)) : [];
  } catch {
    return [];
  }
}
// Throws if there is no room.
const keep = (templates) => {
  localStorage.setItem(KEPT, JSON.stringify(templates));
  return ownTemplates();
};
/** Keeps a letter as a template. `greeting` is taken out, ready for someone else. */
export function keepTemplate({ name, head, blocks, greeting }) {
  const first = blocks.findIndex(({ type, text }) => type === "text" && text.trim());
  const open = blocks.map((block, at) => (at === first && block.text.startsWith(`${greeting},`) ? { ...block, text: DEAR + block.text.slice(greeting.length + 1) } : block));
  return keep([...ownTemplates().filter((one) => one.name.toLowerCase() !== name.toLowerCase()), { id: `${Date.now()}`, name, head, blocks: open }]);
}
export const forgetTemplate = (id) => keep(ownTemplates().filter((one) => one.id !== id));
