// Writing and sending the newsletter, and looking after its list. Only for Zak,
// signed in with Microsoft (api/signin.js).
import { createHash } from 'node:crypto';
import { newsletter } from '../build/email.js';
import { fromHere, refuse, reply } from '../build/guard.js';
import { send } from '../build/mail.js';
import { seal } from '../build/seal.js';
import { endSession, signedIn } from '../build/session.js';
import { canSendNews, hasOffice, HOME, SITE } from '../build/site.js';
import { markSent, subscribers, unsubscribe } from '../build/subscribers.js';

const { M365_CLIENT_SECRET: secret = '', LIVE_URL = SITE } = process.env;
// Microsoft lets a mailbox send 30 messages a minute, so they go ten at a time,
// and the page asks for the next ten.
const BATCH = 10;
const YEARS = 5;

// This runs on stage, but readers should only ever see the live site. Until the
// newsletter is open there, such as while testing, their links come here.
async function readersSite() {
  try {
    const response = await fetch(`${LIVE_URL}/api/newsletter`, { signal: AbortSignal.timeout(4000) });
    if (response.ok && (await response.json()).ready) return LIVE_URL;
  } catch {
    // Not there yet.
  }
  return HOME;
}

async function latest(site) {
  const response = await fetch(`${process.env.LATEST_URL || site}/latest.json`, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`Posts: ${response.status}`);
  return response.json();
}

function toReader(site, issue, { email, confirmed }) {
  const mine = seal({ email }, { secret, purpose: 'newsletter leave', until: Date.now() + YEARS * 365 * 86_400_000 });
  return {
    to: { email },
    ...newsletter({ ...issue, confirmed, leave: `${site}/newsletter?leave=${mine}` }),
    automatic: true,
    headers: {
      'List-Unsubscribe': `<${site}/api/newsletter?leave=${mine}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };
}

export async function POST(request) {
  if (!hasOffice) return new Response('Not found', { status: 404 });
  if (!canSendNews) return refuse(503, "The newsletter isn't switched on for this site yet.");
  if (!fromHere(request)) return refuse(403, 'Please use the page on the website.');
  const user = signedIn(request);
  if (!user) return refuse(401, 'Please sign in first.', { signIn: true });

  const text = await request.text();
  if (text.length > 60_000) return refuse(413, 'That is too long.');
  let data;
  try {
    data = JSON.parse(text) || {};
  } catch {
    return refuse(400, "That didn't arrive properly. Please try again.");
  }
  if (data.action === 'leave') {
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store', 'Set-Cookie': endSession() } });
  }

  try {
    const site = ['open', 'test', 'send'].includes(data.action) ? await readersSite() : null;
    if (data.action === 'open') {
      const [people, posts] = await Promise.all([subscribers(), latest(site)]);
      return reply(200, { ok: true, user, posts, people: people.map(({ email, confirmed }) => ({ email, confirmed })) });
    }
    if (data.action === 'remove') {
      if (typeof data.email !== 'string') return refuse(400, 'Whose?');
      await unsubscribe(data.email.toLowerCase());
      return reply(200, { ok: true });
    }

    const words = (name, most) => (typeof data[name] === 'string' ? data[name].replace(/\r\n?/g, '\n').trim().slice(0, most) : '');
    const heading = words('heading', 120).replace(/\s+/g, ' ');
    const intro = words('intro', 6000);
    if (!heading) return refuse(400, 'Please give it a heading.');
    if (intro.length < 10) return refuse(400, 'Please write an introduction.');
    // Only posts that are on the site, by their addresses.
    const chosen = Array.isArray(data.posts) ? data.posts.slice(0, 9) : [];
    const list = await latest(site);
    const posts = chosen.map((url) => list.find((post) => post.url === url)).filter(Boolean);
    if (posts.length !== chosen.length) return refuse(400, 'One of those posts is no longer on the site. Refresh and choose again.');
    const issue = { heading, intro, posts };

    if (data.action === 'test') {
      const message = toReader(site, issue, { email: user, confirmed: new Date().toISOString() });
      await send({ ...message, subject: `Test: ${message.subject}` });
      return reply(200, { ok: true });
    }
    if (data.action !== 'send') return refuse(400, 'Unknown action.');

    // The same newsletter never goes to anyone twice, even if sending it was
    // interrupted: each person's entry says which they were last sent.
    const mark = createHash('sha256').update(JSON.stringify([heading, intro, chosen])).digest('hex').slice(0, 20);
    const people = await subscribers();
    const waiting = people.filter(({ last }) => last !== mark);
    let gone = 0;
    let missed = 0;
    let wait = 0;
    for (const person of waiting.slice(0, BATCH)) {
      try {
        await markSent(person, mark);
      } catch (error) {
        // They have just unsubscribed.
        if (error.status === 404) continue;
        throw error;
      }
      try {
        await send(toReader(site, issue, person));
        gone++;
      } catch (error) {
        await markSent(person, person.last).catch(() => {});
        console.error(error.message);
        if ([429, 503, 504].includes(error.status)) {
          wait = Math.min(120, error.wait || 30);
          break;
        }
        if (error.status === 400) {
          // An address Microsoft won't take shouldn't stop everyone else's.
          await markSent(person, mark).catch(() => {});
          missed++;
          continue;
        }
        throw error;
      }
    }
    const left = Math.max(0, waiting.length - gone - missed);
    return reply(200, { ok: true, total: people.length, left, missed, wait: wait || (left ? 20 : 0) });
  } catch (error) {
    console.error(error.message);
    const denied = error.status === 403;
    return refuse(502, denied ? "Microsoft won't let the site use the list yet. The permission may still be on its way." : "That didn't work just now. Please try again.");
  }
}
