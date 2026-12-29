import React from "react";
import ReactDOM from "react-dom/client";
import posts, { waiting } from "virtual:posts";
import "./index.css";
import { isWaiting } from "./waiting.js";

// Each HTML file at the root names the page it wants with data-page.
const pages = {
  home: () => import("./pages/Home.jsx"),
  about: () => import("./pages/About.jsx"),
  projects: () => import("./pages/Projects.jsx"),
  post: () => import("./pages/Post.jsx"),
  cookies: () => import("./pages/Cookies.jsx"),
  preview: () => import("./pages/Preview.jsx"),
};

// Only the preview site has this (api/content.js). It is locked until the
// password is entered.
const locked = window.__content?.locked;

const root = document.getElementById("root");
const name = root.dataset.page;
const app = ReactDOM.createRoot(root);

async function show(load, props) {
  const { default: Page } = await load();
  app.render(
    <React.StrictMode>
      <Page {...props} />
    </React.StrictMode>
  );
}

if (locked) show(() => import("./pages/PreviewLock.jsx"), { problem: locked });
else if (isWaiting(waiting, name, window.location.pathname, posts)) {
  show(() => import("./pages/Waiting.jsx"), { page: name, onOpen: () => show(pages[name]) });
} else show(pages[name]);
