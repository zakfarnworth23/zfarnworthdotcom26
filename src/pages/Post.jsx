import React from "react";
import Layout from "../components/Layout.jsx";
import PostView from "../components/PostView.jsx";
import { NewsletterBand } from "../components/SignUp.jsx";
import { postType } from "../storyblok.js";

// The build puts each post's content into its own HTML file. The preview site
// has one page for them all, and finds the post by its address.
const own = document.getElementById("story");
const story = own
  ? JSON.parse(own.textContent)
  : window.__content?.stories?.[window.location.pathname.replace(/\/$/, "")];
if (!own) document.title = `${story ? story.content.title : "Not found"} - Zak Farnworth`;

export default function Post() {
  if (!story) {
    return (
      <Layout page="projects">
        <main className="min-h-[60vh] grid place-items-center px-6 text-center text-[21px] text-apple-subtext">
          There is no post saved at this address.
        </main>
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
