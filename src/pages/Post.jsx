import React from "react";
import Layout from "../components/Layout.jsx";
import PostView from "../components/PostView.jsx";
import { postType } from "../storyblok.js";

// The build puts each post's content into its own HTML file.
const story = JSON.parse(document.getElementById("story").textContent);

export default function Post() {
  return (
    <Layout page={postType(story) === "project" ? "projects" : "news"}>
      <PostView story={story} />
    </Layout>
  );
}
