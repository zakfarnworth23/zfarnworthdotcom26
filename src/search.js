// The site's own pages, with words people might look for.
const pages = [
  { title: "About", href: "/about", summary: "Who I am and what I do.", words: "profile biography skills" },
  { title: "Experience", href: "/#experience", summary: "Where I have worked, and what I did there.", words: "career jobs roles work cv workplace engineer capgemini technician" },
  { title: "Contact", href: "/#contact", summary: "Email, LinkedIn and GitHub.", words: "message form talk get in touch" },
  { title: "Cookies", href: "/cookies", summary: "What is kept on your device, and your choices.", words: "privacy" },
];

// Lower case, with accents and punctuation taken off.
const plain = (text = "") => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[’']/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/**
 * Everything that has all the words typed, best first: words in a title count
 * for more than ones in a summary, and those for more than the rest. `bodies`
 * holds the words of each post, by its address. `posts` can have pages made in
 * Storyblok among them.
 */
export function search(query, posts, bodies = {}) {
  const wanted = plain(query).split(" ").filter(Boolean);
  if (!wanted.length) return [];
  const all = [
    ...posts.map((post) => ({ ...post, words: [post.category?.name, bodies[post.href]].join(" ") })),
    ...pages,
  ];
  return all
    .map((item) => {
      const parts = [plain(item.title), plain(item.summary), plain(item.words)].map((text) => ` ${text}`);
      const scores = wanted.map((word) => (parts[0].includes(` ${word}`) ? 9 : parts[1].includes(` ${word}`) ? 4 : parts[2].includes(` ${word}`) ? 2 : parts.some((part) => word.length > 2 && part.includes(word)) ? 1 : 0));
      return { item, score: scores.includes(0) ? 0 : scores.reduce((a, b) => a + b) };
    })
    .filter(({ score }) => score)
    .sort((a, b) => b.score - a.score || (b.item.date || "").localeCompare(a.item.date || ""))
    .map(({ item }) => item);
}
