import React from "react";
import Layout from "../components/Layout.jsx";
import PostView from "../components/PostView.jsx";

// The build puts each post's content into its own HTML file.
const story = JSON.parse(document.getElementById("story").textContent);

export default function Post() {
  return (
    <Layout page={story.content.type === "project" ? "projects" : "news"}>
      <PostView story={story} />
    </Layout>
  );
}
