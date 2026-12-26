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
  const [expanded, setExpanded] = useState({});
  const content = story?.content;
  const short = [content, ...(content?.body || [])]
    .map((part) => part?.link)
    .filter((link) => typeof link === "string" && /lnkd\.in\/./i.test(link) && !(link in expanded));
  const waiting = short.join(" ");
  useEffect(() => {
    waiting.split(" ").filter(Boolean).forEach((typed) =>
      fetch(`/api/link?url=${encodeURIComponent(typed)}`)
        .then((response) => response.json())
        .then(({ url }) => setExpanded((known) => ({ ...known, [typed]: url })))
        .catch(() => {})
    );
  }, [waiting]);
  const expand = (part) => (expanded[part.link] ? { ...part, link: expanded[part.link] } : part);
  const shown = content && {
    ...story,
    content: { ...expand(content), body: content.body?.map(expand) },
  };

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
