// A post keeps its own copy of a photo's details from when the photo was put in.
// Anything left empty there is filled in from Assets in Storyblok, so that it only
// has to be typed once.
const DETAILS = ["source", "copyright", "alt"];

/** What Storyblok's `resolve_assets` sends along with stories, as { id: details }. */
export const detailsOf = (assets) =>
  Object.fromEntries(
    (assets || []).map(({ id, meta_data, ...asset }) => [id, Object.fromEntries(DETAILS.map((name) => [name, meta_data?.[name] || asset[name]]).filter(([, text]) => text))])
  );

/** Content with the details of its photos filled in. */
export function withDetails(content, details) {
  if (Array.isArray(content)) return content.map((part) => withDetails(part, details));
  if (!content || typeof content !== "object") return content;
  const filled = Object.fromEntries(Object.entries(content).map(([name, part]) => [name, withDetails(part, details)]));
  // `src` is for photos among the words.
  const known = (content.filename || content.src) && details?.[content.id];
  if (known) for (const name of DETAILS) if (known[name] && !filled[name]?.trim?.()) filled[name] = known[name];
  return filled;
}
