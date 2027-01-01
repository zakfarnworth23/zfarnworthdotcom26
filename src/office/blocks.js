import { AlignLeft, Columns2, Grid2x2, Heading, Image, LayoutPanelTop, ListOrdered, Minus, Quote, RectangleHorizontal } from "lucide-react";
import { partsIn, seriesNames } from "../../build/issue.js";

const say = (text) => [{ text }];
const id = () => Math.random().toString(36).slice(2, 10);
const SITE = "https://www.farnworth.org.uk";

/** Every kind of block, and what a new one starts with. */
export const KINDS = {
  heading: { name: "Heading", icon: Heading, start: () => ({ words: say("A new heading.") }) },
  text: { name: "Text", icon: AlignLeft, start: () => ({ words: say("Write something here.") }) },
  picture: { name: "Picture", icon: Image, start: () => ({ src: "", alt: "" }) },
  post: { name: "Post", icon: LayoutPanelTop, start: (free) => ({ url: free[0] || "", look: "large" }) },
  posts: { name: "Two posts", icon: Columns2, start: (free) => ({ urls: [free[0] || "", free[1] || ""] }) },
  cards: { name: "Four posts", icon: Grid2x2, type: "posts", start: (free) => ({ urls: [0, 1, 2, 3].map((at) => free[at] || "") }) },
  series: {
    name: "Series",
    icon: ListOrdered,
    // One that has begun, if there is one.
    start: (_, posts) => {
      const all = Object.keys(seriesNames(posts));
      return { series: all.find((value) => partsIn(posts, value).some(({ out }) => out)) || all[0] || "", ahead: "number", to: "first" };
    },
  },
  button: { name: "Button", icon: RectangleHorizontal, start: () => ({ words: say("Visit my website"), href: SITE }) },
  quote: { name: "Quote", icon: Quote, start: () => ({ words: say("Something worth repeating."), by: "" }) },
  line: { name: "Line", icon: Minus, start: () => ({}) },
};

/** What to call a block, and its picture. */
export const kindOf = (block) => (block.type === "posts" ? { name: "Posts", icon: KINDS.posts.icon } : KINDS[block.type]);

const used = (blocks) => blocks.flatMap((block) => block.urls || block.url || []);

/** A new block. Posts that aren't in the newsletter yet are filled in first. */
export function newBlock(type, { blocks = [], posts = [] } = {}, more) {
  const taken = used(blocks);
  // Drafts are only ever chosen by hand.
  const urls = posts.filter(({ draft }) => !draft).map(({ url }) => url);
  const free = [...urls.filter((url) => !taken.includes(url)), ...urls.filter((url) => taken.includes(url))];
  return { id: id(), type: KINDS[type].type || type, align: "left", ground: "white", space: "normal", ...KINDS[type].start(free, posts), ...more };
}
export const copyOf = (block) => ({ ...block, id: id() });

const month = () => new Date().toLocaleDateString("en-GB", { month: "long" });

export const STARTS = {
  latest: {
    name: "Latest posts",
    make: (all) => {
      const posts = all.filter(({ draft }) => !draft);
      const blocks = [
        newBlock("heading", {}, { words: say(`My ${month()} news.`), size: "large" }),
        newBlock("text", {}, { words: say("Hello [name],\n\nHere’s what I’ve been up to.") }),
      ];
      const add = (type) => blocks.push(newBlock(type, { blocks, posts }));
      if (posts.length) add("post");
      if (posts.length > 2) add("posts");
      return { subject: "", preview: "", blocks };
    },
  },
  note: {
    name: "A short note",
    make: () => ({
      subject: "",
      preview: "",
      blocks: [
        newBlock("heading", {}, { words: say("Hello [name]."), size: "large" }),
        newBlock("text", {}, { words: say("A few words from me.\n\nZak"), size: "large" }),
      ],
    }),
  },
};
