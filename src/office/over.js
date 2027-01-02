// Words over a picture, and how it is cropped. Used by the server too, so there is
// nothing here that needs a browser. compose.js draws it.
export const SHAPES = { whole: null, tall: 1.2, wide: 1.9, slim: 2.8 };
/** What is usual for the words, and for the crop. */
export const USUAL = { title: "", text: "", size: "normal", align: "left", up: 20, colour: "white", shade: true };
export const overOf = (block) => ({ ...USUAL, ...block.over });
export const hasOver = (block) => Boolean(block.over?.title?.trim() || block.over?.text?.trim());
/** Whether a picture has anything drawn into it. */
export const isComposed = (block) => block.type === "picture" && Boolean(block.src) && (hasOver(block) || Boolean(SHAPES[block.shape]));
/** What to say to people who can't see it: the words on it come first. */
export const altOf = (block) => [block.over?.title, block.over?.text, block.alt].map((words) => (words || "").replace(/\s+/g, " ").trim()).filter(Boolean).join(". ").replace(/([.!?])\. /g, "$1 ");
