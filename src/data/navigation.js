import { workExperience } from "./experience.js";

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
