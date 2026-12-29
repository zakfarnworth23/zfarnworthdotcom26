import { comingSoon, typeNames } from "./storyblok.js";

const actions = {
  project: "View the project",
  announcement: "Read the announcement",
  article: "Read the article",
};

/**
 * The slides for the home page, from the "Home hero" page in Storyblok. A slide
 * takes its headline and picture from its post unless it has its own. Slides
 * whose post is missing, unpublished or still scheduled are left out.
 */
export function heroSlides(hero, posts) {
  if (!hero?.enabled) return [];
  return (hero.slides || []).flatMap((slide) => {
    const post = posts.find(({ id }) => id === slide.post);
    if (!post) return [];
    const own = slide.image?.filename ? slide.image : null;
    return [
      {
        key: slide._uid,
        blok: slide,
        href: post.href,
        title: slide.headline || post.title,
        kind: [post.status !== "Counting down" && comingSoon(post.opens), typeNames[post.type] || "News", post.category?.name, post.status].filter(Boolean).join(" · "),
        date: post.date,
        summary: slide.show_summary ? post.summary : "",
        action: comingSoon(post.opens) ? "See the countdown" : post.video ? "Watch the video" : actions[post.type] || "Read the story",
        image: own || post.cover || post.coverPhone,
        phone: slide.image_phone?.filename ? slide.image_phone : own ? null : post.coverPhone,
      },
    ];
  });
}
