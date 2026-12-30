import React from "react";
import Layout from "../components/Layout.jsx";
import PostCards from "../components/PostCards.jsx";
import { news, projects } from "../data/posts.js";
import { WIDE_PAGE } from "../layout.js";

// News used to be at the bottom of this page, so old links to it move on. So
// does this page while there are no projects.
const moved = news.length > 0 && (!projects.length || window.location.hash === "#news");
if (moved) window.location.replace(`/news${window.location.search}`);

export default function Projects() {
  if (moved) return null;
  return (
    <Layout page="projects">
      <main className="safe-x">
        <div className={`${WIDE_PAGE} pt-14 sm:pt-24 pb-20 sm:pb-28`}>
          <h1 className="mb-10 sm:mb-14 text-[clamp(3.25rem,8.4vw,8.75rem)] leading-none font-semibold tracking-[-0.045em]">Projects.</h1>
          <PostCards posts={projects} as="h2" reveal />
        </div>
      </main>
    </Layout>
  );
}
