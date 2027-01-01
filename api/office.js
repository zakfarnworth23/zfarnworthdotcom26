// Writing and sending the newsletter, and looking after its list. Only for Zak,
// signed in with Microsoft (api/signin.js).
import { fromHere, isEmail, refuse, reply } from '../build/guard.js';
import { escape, invitation, OFFICE_PICTURE } from '../build/email.js';
import { checkIssue, partsIn } from '../build/issue.js';
import { forgetIssue, isThisMonth, keepIssue, keptIssue, markOf } from '../build/latest-issue.js';
import { send } from '../build/mail.js';
import { allPosts } from '../build/posts.js';
import { seal } from '../build/seal.js';
import { endSession, signedIn } from '../build/session.js';
import { canSendNews, hasOffice, HOME, PREVIEW, SITE } from '../build/site.js';
import { markSent, subscribers, unsubscribe } from '../build/subscribers.js';
import { toReader } from '../build/to-reader.js';

const { M365_CLIENT_SECRET: secret = '', LIVE_URL = SITE } = process.env;
// Microsoft lets a mailbox send 30 messages a minute, so they go ten at a time,
// and the page asks for the next ten.
const BATCH = 10;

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

// The picture of the office comes from the live site too, once it is there.
async function pictureSite(site) {
  if (site === HOME) return HOME;
  const there = await fetch(`${site}${OFFICE_PICTURE}`, { method: 'HEAD', signal: AbortSignal.timeout(4000) }).catch(() => null);
  return there?.ok ? site : HOME;
}

async function latest(site) {
  const response = await fetch(`${process.env.LATEST_URL || site}/latest.json`, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`Posts: ${response.status}`);
  return response.json();
}

/** The newest posts on the site, and then any others, drafts among them. */
async function everyPost(site) {
  const newest = await latest(site);
  return allPosts(newest).catch((error) => {
    console.error(error.message);
    return newest;
  });
}

const blocksOf = (issue) => (Array.isArray(issue?.blocks) ? issue.blocks : []);
const used = (issue) => new Set(blocksOf(issue).flatMap((block) => block?.urls || block?.url || []).filter(Boolean));
const seriesIn = (issue) => blocksOf(issue).filter((block) => block?.type === 'series').map(({ series }) => series);

export async function POST(request) {
  if (!hasOffice) return new Response('Not found', { status: 404 });
  if (!canSendNews) return refuse(503, "The newsletter isn't switched on for this site yet.");
  if (!fromHere(request)) return refuse(403, 'Please use the page on the website.');
  const user = signedIn(request);
  if (!user) return refuse(401, 'Please sign in first.', { signIn: true });

  const text = await request.text();
  if (text.length > 2_500_000) return refuse(413, 'The pictures are too big altogether. Please take one out.');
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
    const site = ['open', 'test', 'send', 'invite', 'keep'].includes(data.action) ? await readersSite() : null;
    if (data.action === 'open') {
      const [people, posts, kept] = await Promise.all([
        subscribers(),
        everyPost(site),
        keptIssue().catch((error) => console.error(error.message)),
      ]);
      return reply(200, { ok: true, user, posts, join: `${site}/newsletter`, joiners: kept && isThisMonth(kept.time) ? kept : null, people: people.map(({ email, name, confirmed }) => ({ email, name, confirmed })) });
    }
    if (data.action === 'remove') {
      if (typeof data.email !== 'string') return refuse(400, 'Whose?');
      await unsubscribe(data.email.toLowerCase());
      return reply(200, { ok: true });
    }

    const from = ['test', 'send', 'invite'].includes(data.action) ? await pictureSite(site) : null;
    if (data.action === 'forget') {
      await forgetIssue();
      return reply(200, { ok: true });
    }
    // Only for people who have said they'd like one. They aren't added until they
    // press the button themselves (api/newsletter.js), and nothing is kept here.
    if (data.action === 'invite') {
      if (data.agreed !== true) return refuse(400, 'Please only invite people who have said they would like it, and tick the box to say so.');
      const emails = [...new Set((Array.isArray(data.emails) ? data.emails : []).map((email) => String(email).trim().toLowerCase()))].filter(Boolean);
      if (!emails.length) return refuse(400, 'Who would you like to invite?');
      if (emails.length > BATCH) return refuse(400, `Please invite up to ${BATCH} people at a time.`);
      const odd = emails.find((email) => !isEmail(email));
      if (odd) return refuse(400, `“${odd.slice(0, 60)}” doesn't look like an email address.`);
      const line = typeof data.line === 'string' ? data.line.trim().slice(0, 500) : '';
      const have = new Set((await subscribers()).map(({ email }) => email));
      const results = { sent: [], already: [], missed: [] };
      for (const email of emails) {
        if (have.has(email)) {
          results.already.push(email);
          continue;
        }
        const until = Date.now() + 14 * 86_400_000;
        const link = `${site}/newsletter?confirm=${seal({ email }, { secret, purpose: 'newsletter join', until })}`;
        try {
          await send({ to: { email }, ...invitation({ link, line, from }), automatic: true });
          results.sent.push(email);
        } catch (error) {
          console.error(error.message);
          results.missed.push(email);
        }
      }
      return reply(200, { ok: true, ...results });
    }

    const posts = await everyPost(site);
    const clean = checkIssue(data.issue, posts);
    // A test may have them, but nobody else could open the link.
    const early = data.action !== 'test' && posts.find((post) => post.draft && used(clean).has(post.url));
    if (early) return refuse(400, `“${early.title}” isn't published yet, so nobody could open it. Publish it first, then send this.`);
    const empty = data.action !== 'test' && seriesIn(clean).find((value) => !partsIn(posts, value).some(({ out }) => out));
    if (empty) return refuse(400, `No part of “${partsIn(posts, empty)[0].series.name}” is published yet. Publish the first one, then send this.`);
    const issue = { ...clean, posts };

    if (data.action === 'test') {
      const message = toReader(site, issue, { email: user, name: 'Zak', confirmed: new Date().toISOString() }, from);
      // Drafts can only be opened on the preview site, so a test links to them there.
      const html = posts.filter(({ draft }) => draft).reduce((page, { url }) => page.replaceAll(`href="${escape(url)}"`, `href="${escape(url.replace(SITE, PREVIEW))}"`), message.html);
      await send({ ...message, html, subject: `Test: ${message.subject}` });
      return reply(200, { ok: true });
    }
    // For people who join later this month (api/newsletter.js).
    if (data.action === 'keep') {
      // Those in it, with the rest of any series they belong to.
      const own = posts.filter(({ url }) => used(clean).has(url));
      const series = [...seriesIn(clean), ...own.map((post) => post.series?.value)].filter(Boolean);
      const joiners = await keepIssue({ ...clean, posts: posts.filter((post) => own.includes(post) || series.includes(post.series?.value)) }, markOf(clean));
      return reply(200, { ok: true, joiners });
    }
    if (data.action !== 'send') return refuse(400, 'Unknown action.');

    // The same newsletter never goes to anyone twice, even if sending it was
    // interrupted: each person's entry says which they were last sent.
    const mark = markOf(clean);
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
        await send(toReader(site, issue, person, from));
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
    if (error.plain) return refuse(400, error.message);
    console.error(error.message);
    const denied = error.status === 403;
    return refuse(502, denied ? "Microsoft won't let the site use the list yet. The permission may still be on its way." : "That didn't work just now. Please try again.");
  }
}
