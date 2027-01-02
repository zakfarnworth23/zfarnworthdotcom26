import { contacts } from "./contacts.js";
import { workExperience } from "./experience.js";
import { news, newsHref, projects } from "./posts.js";
import { countOf, together } from "../series.js";
import { formatDate } from "../storyblok.js";

// Left out of the menu until there is something to show.
const postsItem = (id, label, href, posts) =>
  posts.length
    ? [
        {
          id,
          label,
          href,
          panel: {
            title: `Latest ${label}`,
            links: together(posts).slice(0, 3).map((post) => ({
              label: post.title,
              detail: post.parts ? `Series · ${countOf(post.parts)}` : formatDate(post.date),
              href: post.href,
            })),
          },
        },
      ]
    : [];

export const navItems = [
  { id: "overview", label: "Home", href: "/" },
  { id: "about", label: "About", href: "/about" },
  {
    id: "experience",
    label: "Experience",
    href: "/#experience",
    panel: {
      title: "Explore Experience",
      links: workExperience.map((exp, i) => ({
        label: exp.role,
        detail: exp.company,
        href: `/#role-${i}`,
      })),
    },
  },
  ...postsItem("projects", "Projects", "/projects", projects),
  ...postsItem("news", "News", newsHref, news),
  {
    id: "contact",
    label: "Contact",
    href: "/#contact",
    panel: {
      title: "Get In Touch",
      links: contacts.map(({ name, text, href }) => ({ label: name, detail: text, href })),
    },
  },
];
