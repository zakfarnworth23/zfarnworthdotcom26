import React from "react";
import Layout from "../components/Layout.jsx";
import PostCards from "../components/PostCards.jsx";
import { news, projects } from "../data/posts.js";

const title = "mb-10 sm:mb-14 font-semibold tracking-[-0.045em] leading-none";

// News leads the page when there are no projects yet.
const NewsHeading = projects.length ? "h2" : "h1";

export default function Projects() {
  return (
    <Layout page={projects.length ? "projects" : "news"}>
      <main className="safe-x">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-10 lg:px-16 pt-14 sm:pt-24 pb-20 sm:pb-28">
          {projects.length > 0 && (
            <>
              <h1 className={`text-[clamp(3.25rem,8.4vw,8.75rem)] ${title}`}>Projects.</h1>
              <PostCards posts={projects} as="h2" />
            </>
          )}

          {news.length > 0 && (
            <section id="news" className={`scroll-mt-11 ${projects.length ? "pt-20 sm:pt-28" : ""}`}>
              <NewsHeading className={`text-[clamp(2.75rem,6vw,6rem)] ${title}`}>News.</NewsHeading>
              <PostCards posts={news} as={projects.length ? "h3" : "h2"} />
            </section>
          )}
        </div>
      </main>
    </Layout>
  );
}
