import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";

// Each HTML file at the root names the page it wants with data-page.
const pages = {
  home: () => import("./pages/Home.jsx"),
  about: () => import("./pages/About.jsx"),
  projects: () => import("./pages/Projects.jsx"),
  post: () => import("./pages/Post.jsx"),
  cookies: () => import("./pages/Cookies.jsx"),
  preview: () => import("./pages/Preview.jsx"),
};

const root = document.getElementById("root");

pages[root.dataset.page]().then(({ default: Page }) => {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <Page />
    </React.StrictMode>
  );
});
