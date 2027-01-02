import React, { useEffect, useMemo, useState } from "react";
import Fitted, { isFitted } from "./Fitted.jsx";
import TheOffice from "./TheOffice.jsx";
import posts, { categories } from "virtual:posts";
import AboutView, { chosenPosts } from "../components/AboutView.jsx";
import HomeHero from "../components/HomeHero.jsx";
import Layout from "../components/Layout.jsx";
import NewsView from "../components/NewsView.jsx";
import PageView from "../components/PageView.jsx";
import { ExtraPosts } from "../components/PostRow.jsx";
import PostView from "../components/PostView.jsx";
import { heroSlides } from "../hero.js";
import { WelcomeView } from "../components/Welcome.jsx";
import { editable, readTime } from "../storyblok.js";
import { withDetails } from "../photos.js";
import { welcomeStatus } from "../welcome.js";
import { ukTime } from "../components/Countdown.jsx";

// What to know about the home hero that the picture alone doesn't tell you.
function heroNote(hero, slides) {
  if (!hero.enabled) return "Featured posts are switched off, so visitors see this.";
  if (!slides.length) return "Add a slide and choose a post. Until then, visitors see this.";
  const hidden = slides.filter(({ blok }) => !posts.some(({ id }) => id === blok.post)).map(({ title }) => `“${title}”`);
  if (!hidden.length) return null;
  const names = hidden.join(hidden.length > 2 ? ", " : " and ");
  return `Only you can see ${names} here. Visitors will once ${hidden.length > 1 ? "they are" : "it is"} live.`;
}

function aboutNote(about, picks) {
  if (!about.posts?.length) return "Choose some posts and they will show here. Until then, visitors don't see this part.";
  const hidden = picks.filter(({ id }) => !posts.some((post) => post.id === id)).map(({ title }) => `“${title}”`);
  return hidden.length ? `Only you can see ${hidden.join(" and ")} here until it's live.` : null;
}

const welcomeNote = (welcome) =>
  ({
    off: welcome.enabled ? "Add a heading. Until then, visitors don't see this." : "This is switched off, so visitors don't see it.",
    waiting: `Visitors will see this from ${ukTime(readTime(welcome.starts) || new Date())}.`,
    ended: "Its time has passed, so visitors don't see it now.",
  })[welcomeStatus(welcome)];

/** The page the Storyblok editor shows. */
export default function Preview() {
  return window.self === window.top || isFitted() ? <Page /> : <Fitted />;
}

/** The page itself. It redraws as you edit. */
function Page() {
  const [story, setStory] = useState(null);
  const [photos, setPhotos] = useState({});
  const [profiles, setProfiles] = useState({});
  const [message, setMessage] = useState("Loading…");

  useEffect(() => {
    fetch(`/api/story${window.location.search}`)
      .then((response) => response.json())
      .then((data) => {
        if (!data.story) return setMessage(data.error);
        setPhotos(data.photos || {});
        setProfiles(data.profiles || {});
        setStory(data.story);
      })
      .catch(() => setMessage("This page only works on the Vercel site"));

    // Outside the editor there is nothing to listen to.
    if (window.self === window.top) return;
    const script = document.createElement("script");
    script.src = "https://app.storyblok.com/f/storyblok-v2-latest.js";
    script.onload = () => {
      const bridge = new window.StoryblokBridge({ customParent: window.location.origin });
      bridge.on("input", (event) => setStory(event.story));
      bridge.on(["published", "change"], () => window.location.reload());
    };
    document.head.append(script);
  }, []);

  // LinkedIn's short share addresses have to be looked up before they can show.
  const [expanded, setExpanded] = useState({});
  const content = useMemo(() => withDetails(story?.content, photos), [story, photos]);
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

  // The latest version of each post chosen on the home hero or About page,
  // published or not.
  const [drafts, setDrafts] = useState([]);
  const chosen = {
    home_hero: () => (content.slides || []).map(({ post }) => post),
    about_page: () => content.posts || [],
    web_page: () => (content.body || []).flatMap(({ component, show, posts: picks }) => (component === "post_row" && show === "chosen" && picks) || []),
    news_page: () => [content.lead, ...(content.sections || []).flatMap(({ posts: picks }) => picks || [])],
  }[content?.component];
  const wanted = chosen ? chosen().filter(Boolean).join(",") : "";

  // The other parts of a post's series, as they are saved now.
  const [series, setSeries] = useState(null);
  const inSeries = content?.component === "post" ? content.series || "" : "";
  useEffect(() => {
    setSeries(null);
    if (!inSeries) return;
    let gone = false;
    fetch(`/api/story${window.location.search}&series=${encodeURIComponent(inSeries)}`)
      .then((response) => response.json())
      .then((data) => !gone && data.name && setSeries(data))
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [inSeries]);

  // The About page is always light, like about.html.
  const light = content?.component === "about_page";
  useEffect(() => {
    document.documentElement.classList.toggle("theme-light", light);
  }, [light]);
  useEffect(() => {
    if (!wanted) return;
    fetch(`/api/story${window.location.search}&posts=${wanted}`)
      .then((response) => response.json())
      .then((data) => data.posts && setDrafts(data.posts.map((post) => ({ ...post, category: categories[post.category] && { name: categories[post.category] } }))))
      .catch(() => {});
  }, [wanted]);

  if (content?.component === "home_hero") {
    const slides = heroSlides(content, [...drafts, ...posts]);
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

  if (content?.component === "office_page") {
    return <div {...editable(content)}><TheOffice saved={content} /></div>;
  }

  if (content?.component === "web_page") {
    return (
      <Layout page={story.full_slug}>
        <ExtraPosts.Provider value={drafts}><PageView page={shown} preview /></ExtraPosts.Provider>
      </Layout>
    );
  }

  if (content?.component === "welcome_screen") {
    const note = welcomeNote(content);
    return (
      <div className="h-[100dvh] flex flex-col bg-black">
        <div className="flex-1 min-h-0 overflow-y-auto"><WelcomeView welcome={content} onFollow={(event) => event.preventDefault()} /></div>
        {note && <p className="flex-none px-6 py-4 text-center text-[17px] text-white bg-apple-button">{note}</p>}
      </div>
    );
  }

  if (content?.component === "news_page") {
    const all = [...drafts, ...posts.filter(({ id }) => !drafts.some((draft) => draft.id === id))];
    return (
      <Layout page="news">
        <div {...editable(content)}>
          <NewsView config={content} items={posts} posts={all} />
        </div>
      </Layout>
    );
  }

  if (light) {
    const picks = chosenPosts(content, [...drafts, ...posts]);
    const note = aboutNote(content, picks);
    return (
      <Layout page="about" darkNav>
        <div {...editable(content)}>
          <AboutView picks={picks} heading={content.heading} />
          {note && <p className="px-6 py-5 text-center text-[17px] text-white bg-apple-button">{note}</p>}
        </div>
      </Layout>
    );
  }

  return (
    <Layout page="projects">
      {story?.content?.component === "post" ? (
        <PostView story={shown} preview series={series} profiles={profiles} />
      ) : (
        <main className="min-h-[70vh] grid place-items-center px-6 text-center text-[21px] text-apple-subtext">
          {story ? "Choose a post to preview it here" : message}
        </main>
      )}
    </Layout>
  );
}
