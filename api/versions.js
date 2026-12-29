// The versions of the website that Storyblok offers to go back to. The list is
// kept on the website-versions branch by scripts/website-update.mjs.
const LIST = 'https://raw.githubusercontent.com/zakfarnworth23/zfarnworthdotcom26/website-versions/versions.json';

export async function GET() {
  const response = await fetch(LIST).catch(() => null);
  return Response.json(response?.ok ? await response.json() : [], {
    headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=60' },
  });
}
