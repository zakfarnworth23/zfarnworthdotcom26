import React, { useEffect, useState } from "react";
import posts from "virtual:posts";
import HomeHero from "../components/HomeHero.jsx";
import Layout from "../components/Layout.jsx";
import PostView from "../components/PostView.jsx";
import { heroSlides } from "../hero.js";
import { editable } from "../storyblok.js";

// What to know about the home hero that the picture alone doesn't tell you.
function heroNote(hero, slides) {
  const chosen = (hero.slides || []).filter(({ post }) => post);
  if (!hero.enabled) return "Featured posts are switched off, so visitors see this.";
  if (!chosen.length) return "Add a slide and choose a post. Until then, visitors see this.";
  const missing = chosen.length - slides.length;
  if (missing) return `${missing} of ${chosen.length} chosen posts won't show, because they aren't published yet.`;
  return null;
}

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

  if (content?.component === "home_hero") {
    const slides = heroSlides(content, posts);
    const note = heroNote(content, slides);
    return (
      <Layout page="overview" overPicture={slides.length > 0}>
        <main {...editable(content)}>
          {/* Starts again when slides are added, removed or reordered. */}
          <HomeHero key={slides.map(({ key }) => key).join()} slides={slides} startPaused />
          {note && <p className="px-6 py-5 text-center text-[17px] text-white bg-apple-button">{note}</p>}
        </main>
      </Layout>
    );
  }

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
