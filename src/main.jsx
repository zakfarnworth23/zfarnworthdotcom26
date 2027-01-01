import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";

// Each HTML file at the root names the page it wants with data-page.
const pages = {
  home: () => import("./pages/Home.jsx"),
  about: () => import("./pages/About.jsx"),
  projects: () => import("./pages/Projects.jsx"),
  news: () => import("./pages/News.jsx"),
  post: () => import("./pages/Post.jsx"),
  search: () => import("./pages/Search.jsx"),
  "the-office": () => import("./pages/TheOffice.jsx"),
  newsletter: () => import("./pages/Newsletter.jsx"),
  privacy: () => import("./pages/Privacy.jsx"),
  // Zak's own pages. Their code is left out of every site but stage.
  ...(__OFFICE__ && { letter: () => import("./pages/Letter.jsx"), office: () => import("./pages/Office.jsx") }),
  missing: () => import("./pages/Missing.jsx"),
  cookies: () => import("./pages/Cookies.jsx"),
  preview: () => import("./pages/Preview.jsx"),
};

// Only the preview site has this (api/content.js). It is locked until the
// password is entered.
const locked = window.__content?.locked;

const root = document.getElementById("root");
const page = locked ? () => import("./pages/PreviewLock.jsx") : pages[root.dataset.page];

page().then(({ default: Page }) => {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <Page problem={locked} />
    </React.StrictMode>
  );
});
