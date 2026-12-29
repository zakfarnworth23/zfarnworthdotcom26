import React from "react";
import posts, { about } from "virtual:posts";
import AboutView, { chosenPosts } from "../components/AboutView.jsx";
import Layout from "../components/Layout.jsx";

// Always light under a dark navigation bar, whatever the device setting, so
// the portrait's white background blends into the page. The light half is the
// `theme-light` class in about.html.
export default function About() {
  return (
    <Layout page="about" darkNav>
      <AboutView picks={chosenPosts(about, posts)} heading={about?.heading} />
    </Layout>
  );
}
