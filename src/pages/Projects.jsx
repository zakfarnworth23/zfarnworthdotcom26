import React from "react";
import { news, projects } from "../data/posts.js";
import News from "./News.jsx";

// News used to be at the bottom of this page, so old links to it move on. So
// does this page while there are no projects.
const moved = news.length > 0 && (!projects.length || window.location.hash === "#news");
if (moved) window.location.replace(`/news${window.location.search}`);

export default function Projects() {
  return moved ? null : <News type="project" />;
}
