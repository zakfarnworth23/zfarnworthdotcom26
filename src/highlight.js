// Colours code with highlight.js. Only posts with code load it, and only the
// languages they use. To add one: put it here and in storyblok/components.js.
const languages = {
  powershell: ["PowerShell", () => import("highlight.js/lib/languages/powershell")],
  bash: ["Bash", () => import("highlight.js/lib/languages/bash")],
  typescript: ["TypeScript", () => import("highlight.js/lib/languages/typescript")],
  javascript: ["JavaScript", () => import("highlight.js/lib/languages/javascript")],
  csharp: ["C#", () => import("highlight.js/lib/languages/csharp")],
  python: ["Python", () => import("highlight.js/lib/languages/python")],
  json: ["JSON", () => import("highlight.js/lib/languages/json")],
  yaml: ["YAML", () => import("highlight.js/lib/languages/yaml")],
  html: ["HTML", () => import("highlight.js/lib/languages/xml")],
  css: ["CSS", () => import("highlight.js/lib/languages/css")],
  sql: ["SQL", () => import("highlight.js/lib/languages/sql")],
};
const nicknames = { ps1: "powershell", shell: "bash", sh: "bash", ts: "typescript", tsx: "typescript", js: "javascript", jsx: "javascript", cs: "csharp", py: "python", yml: "yaml", xml: "html" };

const known = (language = "") => {
  const name = (language || "").toLowerCase();
  return nicknames[name] || name;
};

export const languageName = (language) => languages[known(language)]?.[0] || "";

/** The code as coloured HTML, safely escaped, or null for plain text. */
export async function highlight(code, language) {
  const name = known(language);
  if (!languages[name]) return null;
  const [{ default: hljs }, { default: grammar }] = await Promise.all([
    import("highlight.js/lib/core"),
    languages[name][1](),
  ]);
  if (!hljs.getLanguage(name)) hljs.registerLanguage(name, grammar);
  return hljs.highlight(code, { language: name, ignoreIllegals: true }).value;
}
