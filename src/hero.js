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
        image: own || post.cover || post.coverPhone,
        phone: slide.image_phone?.filename ? slide.image_phone : own ? null : post.coverPhone,
      },
    ];
  });
}
