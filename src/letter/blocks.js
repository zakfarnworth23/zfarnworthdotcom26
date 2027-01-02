// A letter is a list of blocks: { type, text }, or { type: "picture", src, size }
// where `size` is its { width, height }. A list has an item on each line.
export const TYPES = ["text", "heading", "list", "quote", "line", "picture"];
export const hasWords = (type) => type !== "line" && type !== "picture";

const id = () => Math.random().toString(36).slice(2, 10);
export const newBlock = (type, more) => ({ id: id(), type, ...(hasWords(type) && { text: "" }), ...more });
export const copyOf = (block) => ({ ...block, id: id() });

/** Plain words as blocks, one for each paragraph. */
export const blocksOf = (text) => text.split(/\n{2,}/).map((part) => newBlock("text", { text: part }));

/** All the words in a letter. */
export const wordsOf = (blocks) => blocks.map(({ text }) => text || "").join("\n\n");
export const isEmpty = ({ type, text, src }) => (hasWords(type) ? !text.trim() : type === "picture" && !src);
