// Lets the Storyblok preview show a post from LinkedIn's short share address.
// It only ever looks up lnkd.in addresses.
import { expandLink } from '../build/link-preview.js';

export async function GET(request) {
  const url = new URL(request.url).searchParams.get('url') || '';
  return Response.json(
    { url: await expandLink(url) },
    { headers: { 'Cache-Control': 'public, max-age=3600' } }
  );
}
