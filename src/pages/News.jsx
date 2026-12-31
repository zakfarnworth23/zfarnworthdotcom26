import React, { useState } from "react";
import posts, { newsPage } from "virtual:posts";
import Layout from "../components/Layout.jsx";
import NewsView from "../components/NewsView.jsx";
import { NewsletterBand } from "../components/SignUp.jsx";

/** News and projects together. /projects opens it with only projects showing. */
export default function News({ type = null }) {
  const [shown, setShown] = useState(type);
  const show = (next) => {
    setShown(next);
    document.title = `${next === "project" ? "Projects" : "News"} - Zak Farnworth`;
  };
  return (
    <Layout page={shown === "project" ? "projects" : "news"}>
      <NewsView config={newsPage} items={posts} posts={posts} type={type} onShow={show} />
      <NewsletterBand />
    </Layout>
  );
}
