import React from "react";
import Layout from "../components/Layout.jsx";
import { news, projects } from "../data/posts.js";
import { formatDate, imageProps, typeNames } from "../storyblok.js";

// The newest project spans the full width; earlier ones sit side by side.
function ProjectTile({ post, featured }) {
  const cover = imageProps(post.cover, featured ? "100vw" : "(min-width: 768px) 50vw, 100vw");
  return (
    <a
      href={`/projects/${post.slug}`}
      className={`group flex flex-col rounded-[28px] overflow-hidden bg-apple-bg ${featured ? "md:col-span-2" : ""}`}
    >
      {cover && (
        <div className={`overflow-hidden ${featured ? "aspect-[4/3] sm:aspect-[21/9]" : "aspect-[4/3] sm:aspect-video"}`}>
          <img
            {...cover}
            className="w-full h-full object-cover motion-safe:transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.03]"
          />
        </div>
      )}
      <div className={`flex-1 px-6 py-8 sm:p-10 ${featured ? "xl:p-14" : ""} ${cover ? "" : "flex flex-col justify-end"}`}>
        <p className="text-[15px] font-medium text-apple-subtext">
          <time dateTime={post.date}>{formatDate(post.date)}</time>
        </p>
        <h2
          className={`mt-3 font-semibold text-balance break-words ${
            featured
              ? "text-[clamp(2.25rem,5vw,5rem)] leading-[1.02] tracking-[-0.04em]"
              : "text-[clamp(1.75rem,2.8vw,2.75rem)] leading-[1.08] tracking-[-0.03em]"
          }`}
        >
          {post.title}
        </h2>
        <p className="mt-4 max-w-[680px] text-lg sm:text-[21px] leading-[1.4] text-apple-subtext text-pretty">
          {post.summary}
        </p>
      </div>
    </a>
  );
}

const NewsRow = ({ post }) => (
  <li className="border-t border-apple-border">
    <a href={`/projects/${post.slug}`} className="group grid lg:grid-cols-4 gap-x-8 gap-y-2 py-7 sm:py-9">
      <p className="text-[15px] sm:text-[17px] text-apple-subtext">
        <time dateTime={post.date}>{formatDate(post.date)}</time> · {typeNames[post.type] || "News"}
      </p>
      <div className="lg:col-span-3">
        <h3 className="text-2xl sm:text-[32px] leading-tight font-semibold tracking-[-0.025em] group-hover:text-apple-blue transition-colors">
          {post.title}
        </h3>
        <p className="mt-2 text-[17px] sm:text-lg leading-[1.45] text-apple-subtext">{post.summary}</p>
      </div>
    </a>
  </li>
);

const title = "font-semibold tracking-[-0.045em] leading-none";

// News leads the page when there are no projects yet.
const NewsHeading = projects.length ? "h2" : "h1";

export default function Projects() {
  return (
    <Layout page={projects.length ? "projects" : "news"}>
      <main className="safe-x">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-24 pb-20 sm:pb-28">
          {projects.length > 0 && (
            <>
              <h1 className={`px-2 sm:px-4 lg:px-8 mb-10 sm:mb-14 text-[clamp(3.25rem,8.4vw,8.75rem)] ${title}`}>
                Projects.
              </h1>
              <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
                {projects.map((post, i) => (
                  <ProjectTile key={post.slug} post={post} featured={i === 0} />
                ))}
              </div>
            </>
          )}

          {news.length > 0 && (
            <section id="news" className={`scroll-mt-11 px-2 sm:px-4 lg:px-8 ${projects.length ? "pt-20 sm:pt-28" : ""}`}>
              <NewsHeading className={`mb-10 sm:mb-14 text-[clamp(2.75rem,6vw,6rem)] ${title}`}>News.</NewsHeading>
              <ul className="border-b border-apple-border">
                {news.map((post) => <NewsRow key={post.slug} post={post} />)}
              </ul>
            </section>
          )}
        </div>
      </main>
    </Layout>
  );
}
