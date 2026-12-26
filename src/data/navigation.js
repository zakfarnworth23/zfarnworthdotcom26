import { workExperience } from "./experience.js";
import { news, projects } from "./posts.js";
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
            links: posts.slice(0, 3).map((post) => ({
              label: post.title,
              detail: formatDate(post.date),
              href: `/projects/${post.slug}`,
            })),
          },
        },
      ]
    : [];

export const navItems = [
  { id: "overview", label: "Overview", href: "/" },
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
  ...postsItem("news", "News", "/projects#news", news),
  { id: "about", label: "About", href: "/about" },
  {
    id: "connect",
    label: "Connect",
    href: "/#contact",
    panel: {
      title: "Get In Touch",
      links: [
        { label: "Email", detail: "mailer@farnworth.org.uk", href: "mailto:mailer@farnworth.org.uk" },
        { label: "LinkedIn", detail: "Professional Network", href: "https://linkedin.com/in/zakfarnworth" },
        { label: "GitHub", detail: "Code Repositories", href: "https://github.com" },
      ],
    },
  },
];
