/**
 * Who wrote a post, as { name, photo }. Each profile is an entry in "Profiles"
 * under Datasources in Storyblok: a name, with the link of a photo in Assets as its
 * value. `profiles` is those as { link: name }.
 */
export function authorOf({ author: chosen }, profiles) {
  if (!chosen) return null;
  const known = Object.entries(profiles || {});
  // Posts keep the link, so a new photo leaves them with the old one. While there
  // is only one profile, it is clear which one they mean.
  const [link, name] = known.find(([link]) => link === chosen) || (known.length === 1 ? known[0] : []);
  return name ? { name, photo: link } : null;
}
