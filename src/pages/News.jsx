import React from "react";
import posts, { newsPage } from "virtual:posts";
import Layout from "../components/Layout.jsx";
import NewsView from "../components/NewsView.jsx";
import { news } from "../data/posts.js";

export default function News() {
  return (
    <Layout page="news">
      <NewsView config={newsPage} news={news} posts={posts} />
    </Layout>
  );
}
