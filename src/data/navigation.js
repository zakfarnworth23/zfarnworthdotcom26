import posts from "virtual:posts";
import { workExperience } from "./experience.js";
import { typeNames } from "../storyblok.js";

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
  // Appears once there is something to show.
  ...(posts.length
    ? [
        {
          id: "projects",
          label: "Projects",
          href: "/projects",
          panel: {
            title: "Latest",
            links: posts.slice(0, 3).map((post) => ({
              label: post.title,
              detail: typeNames[post.type],
              href: `/projects/${post.slug}`,
            })),
          },
        },
      ]
    : []),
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
