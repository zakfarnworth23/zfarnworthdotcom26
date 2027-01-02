import React from "react";
import Layout from "../components/Layout.jsx";
import PageView from "../components/PageView.jsx";
import PostView from "../components/PostView.jsx";
import { NewsletterBand } from "../components/SignUp.jsx";
import { pageTitle } from "../own-page.js";
import { postType } from "../storyblok.js";

// The build puts each post, and each page made from blocks, into its own HTML file. The preview site
// has one page for them all, and finds the post by its address.
const own = document.getElementById("story");
const story = own
  ? JSON.parse(own.textContent)
  : window.__content?.stories?.[window.location.pathname.replace(/\/$/, "")];
const ownPage = story?.content.component === "web_page";
if (!own) document.title = `${!story ? "Not found" : ownPage ? pageTitle(story) : story.content.title} - Zak Farnworth`;

export default function Post() {
  if (!story) {
    return (
      <Layout page="projects">
        <main className="min-h-[60vh] grid place-items-center px-6 text-center text-[21px] text-apple-subtext">
          There is nothing saved at this address.
        </main>
      </Layout>
    );
  }
  if (ownPage) {
    return (
      <Layout page={story.full_slug}>
        <PageView page={story} />
        <NewsletterBand />
      </Layout>
    );
  }
  return (
    <Layout page={postType(story) === "project" ? "projects" : "news"}>
      <PostView story={story} />
      <NewsletterBand />
    </Layout>
  );
}
