import React, { useEffect, useState } from "react";
import Layout from "../components/Layout.jsx";
import PostView from "../components/PostView.jsx";

/** The page the Storyblok editor shows. It redraws as you edit. */
export default function Preview() {
  const [story, setStory] = useState(null);
  const [message, setMessage] = useState("Loading…");

  useEffect(() => {
    fetch(`/api/story${window.location.search}`)
      .then((response) => response.json())
      .then((data) => (data.story ? setStory(data.story) : setMessage(data.error)))
      .catch(() => setMessage("This page only works on the Vercel site"));

    // Outside the editor there is nothing to listen to.
    if (window.self === window.top) return;
    const script = document.createElement("script");
    script.src = "https://app.storyblok.com/f/storyblok-v2-latest.js";
    script.onload = () => {
      const bridge = new window.StoryblokBridge();
      bridge.on("input", (event) => setStory(event.story));
      bridge.on(["published", "change"], () => window.location.reload());
    };
    document.head.append(script);
  }, []);

  // LinkedIn's short share addresses have to be looked up before they can show.
  const typed = story?.content?.link || "";
  const [expanded, setExpanded] = useState({});
  useEffect(() => {
    if (!/lnkd\.in\/./i.test(typed)) return;
    fetch(`/api/link?url=${encodeURIComponent(typed)}`)
      .then((response) => response.json())
      .then(({ url }) => setExpanded({ from: typed, to: url }))
      .catch(() => {});
  }, [typed]);
  const shown =
    expanded.from === typed && story
      ? { ...story, content: { ...story.content, link: expanded.to } }
      : story;

  return (
    <Layout page="projects">
      {story?.content?.component === "post" ? (
        <PostView story={shown} preview />
      ) : (
        <main className="min-h-[70vh] grid place-items-center px-6 text-center text-[21px] text-apple-subtext">
          {story ? "Choose a post to preview it here" : message}
        </main>
      )}
    </Layout>
  );
}
