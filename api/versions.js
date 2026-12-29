// The versions of the website to choose from in Storyblok. The earlier ones are
// listed on the website-versions branch by scripts/website-update.mjs.
const LIST = 'https://raw.githubusercontent.com/zakfarnworth23/zfarnworthdotcom26/website-versions/versions.json';

export async function GET() {
  const response = await fetch(LIST).catch(() => null);
  const earlier = response?.ok ? await response.json() : [];
  return Response.json([{ name: 'The newest one, as on preview', value: 'preview' }, ...earlier], {
    headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=60' },
  });
}
