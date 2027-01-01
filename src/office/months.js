import { newBlock } from "./blocks.js";

const pictures = import.meta.glob("./months/*.jpg", { eager: true, query: "?url", import: "default" });
const say = (text) => [{ text }];
const SITE = "https://www.farnworth.org.uk";
// Where the button goes: to the projects, once there are some.
const more = (posts) =>
  posts.some(({ url }) => url.includes("/projects/"))
    ? { words: say("See all my projects"), href: `${SITE}/projects` }
    : { words: say("See all my news"), href: `${SITE}/news` };

// The heading each month starts with, and how it is laid out.
const MONTHS = {
  january: ["January", "A fresh start.", "story"],
  february: ["February", "What I’m building.", "story"],
  march: ["March", "Something new.", "list"],
  april: ["April", "Quick updates.", "cards"],
  may: ["May", "Made this month.", "story"],
  june: ["June", "Halfway there.", "story"],
  july: ["July", "Summer reading.", "list"],
  august: ["August", "In the workshop.", "story"],
  september: ["September", "Back to it.", "cards"],
  october: ["October", "After dark.", "story"],
  november: ["November", "Worth a look.", "story"],
  december: ["December", "The year in review.", "cards"],
};
// These have their colour behind everything.
const DARK = ["february", "may", "august", "november"];

const layouts = {
  story: (add, { posts, ground }) => {
    if (posts.length) add("post", { ground, space: "more" });
    if (posts.length > 2) add("posts", { ground });
    add("button", { ground, ...more(posts), space: "more" });
  },
  list: (add, { posts }) => {
    posts.slice(0, 4).forEach((post, at) => {
      if (at) add("line", { space: "less" });
      add("post", { url: post.url, look: "side" });
    });
    add("button", { ...more(posts), space: "more" });
  },
  cards: (add, { posts }) => {
    if (posts.length) add("posts", { urls: posts.slice(0, posts.length > 3 ? 4 : 2).map(({ url }) => url), space: "more" });
    add("quote", { ground: "deep", words: say("Build it, break it, then build it better."), space: "less" });
    add("button", { ground: "deep", ...more(posts) });
  },
};

/** A month's newsletter. `picture` is the address, or the data, of its picture. */
function make(key, all, picture) {
  const posts = all.filter(({ draft }) => !draft);
  const [name, heading, layout] = MONTHS[key];
  const dark = DARK.includes(key);
  const ground = dark ? "deep" : "white";
  const top = dark || layout === "list" ? "deep" : "white";
  const blocks = [];
  const add = (type, more) => blocks.push(newBlock(type, { blocks, posts }, more));
  add("picture", { src: picture, alt: name, wide: true, space: "none", ground });
  add("heading", { words: say(heading), ground: top, space: "none" });
  add("text", { words: say("Hello [name],\n\nHere’s what I’ve been working on, and a few things worth a look."), ground: top });
  layouts[layout](add, { posts, ground });
  return { subject: "", preview: "", theme: key, blocks };
}

const asData = async (address) => {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(`Picture: ${answer.status}`);
  const file = new Blob([await answer.arrayBuffer()], { type: "image/jpeg" });
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/** Every month, with `show` for a look at it and `use` for one to send. */
export const months = (posts) =>
  Object.entries(MONTHS).map(([key, [name]]) => {
    const address = pictures[`./months/${key}.jpg`];
    return {
      key,
      name,
      picture: address,
      show: () => make(key, posts, address),
      // The picture goes inside the email, so it doesn't rely on this site.
      use: async () => make(key, posts, await asData(address)),
    };
  });
