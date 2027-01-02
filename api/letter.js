// Sends a letter: a reply to a contact form message, where the link in the email
// that Zak gets says who it is for and can write to nobody else, or a new one to
// anyone. For both, Zak has to be signed in with Microsoft (api/signin.js).
import { covering } from '../build/email.js';
import { fromHere, isEmail, reply } from '../build/guard.js';
import { makeLetter, openLink, unprintable } from '../build/letter.js';
import { send } from '../build/mail.js';
import { plainPage } from '../build/page.js';
import { endSession, signedIn } from '../build/session.js';
import { canSendMail, hasOffice } from '../build/site.js';
import { hasWords, isEmpty, TYPES, wordsOf } from '../src/letter/blocks.js';
import { HEADS, tidy } from '../src/letter/layout.js';

const { M365_CLIENT_SECRET: secret = '', LETTER_USER: allowed = '' } = process.env;

// Slows down a burst while this copy of the function stays awake.
let sent = [];

const MOST_PICTURES = 2_600_000; // characters, for all of them together

// Rebuilds a letter's blocks from only the parts that are allowed. Returns what is
// wrong with them instead, in words that Zak can act on.
function checkBlocks(sent) {
  if (!Array.isArray(sent) || sent.length > 80) return 'That letter is too long. Please take some of it out.';
  let pictures = 0;
  const blocks = [];
  for (const [id, block] of sent.entries()) {
    if (!TYPES.includes(block?.type)) return 'Part of the letter is of a kind this page does not know. Refresh and try again.';
    if (block.type === 'picture') {
      if (!block.src) continue;
      // The first letters show that it really is a JPEG or PNG.
      const [, png, jpeg] = /^data:image\/(?:png;base64,(iVBORw0KGgo[A-Za-z\d+/]*={0,2})|jpeg;base64,(\/9j\/[A-Za-z\d+/]*={0,2}))$/.exec(typeof block.src === 'string' ? block.src : '') || [];
      if (!png && !jpeg) return "One of the pictures didn't work. Please choose it again.";
      pictures += block.src.length;
      if (pictures > MOST_PICTURES) return 'The pictures are too big altogether. Please take one out.';
      blocks.push({ id, type: 'picture', src: true, png: Boolean(png), bytes: Buffer.from(png || jpeg, 'base64') });
      continue;
    }
    const clean = { id, type: block.type, text: hasWords(block.type) && typeof block.text === 'string' ? tidy(block.text) : '' };
    if (!isEmpty(clean)) blocks.push(clean);
  }
  return blocks;
}

export async function POST(request) {
  if (!hasOffice) return new Response('Not found', { status: 404 });
  // "See the PDF" is an ordinary form that opens in a new tab, as browsers differ
  // over showing a PDF any other way. What goes wrong there is shown as a page.
  const isForm = (request.headers.get('content-type') || '').startsWith('application/x-www-form-urlencoded');
  const refuse = (status, error, more) => (isForm ? plainPage(status, error) : reply(status, { ok: false, error, ...more }));

  if (!canSendMail || !allowed) return refuse(503, "Email isn't set up for this site yet.");
  if (!fromHere(request)) return refuse(403, 'Please use the page on the website.');
  const user = signedIn(request);
  if (!user) return refuse(401, 'Please sign in first. Close this tab and refresh the letter.', { signIn: true });

  const body = await request.text();
  if (body.length > 4_200_000) return refuse(413, 'That letter is too big. Please take out a picture, or draw your signature.');
  let data;
  try {
    data = (isForm ? { ...Object.fromEntries(new URLSearchParams(body)), action: 'preview' } : JSON.parse(body)) || {};
  } catch {
    return refuse(400, "That didn't arrive properly. Please try again.");
  }
  if (data.action === 'leave') {
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store', 'Set-Cookie': endSession() } });
  }
  // A form can only send words.
  const fresh = data.fresh === true || data.fresh === 'yes';
  const typed = (value, most) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, most) : '');
  const person = fresh ? { name: typed(data.name, 100), email: typed(data.email, 254) } : openLink(data.to, secret);
  if (!person) return refuse(403, 'This link has run out, or is incomplete. Open it again from the email, or reply by email instead.');
  if (data.action === 'open') return reply(200, { ok: true, ...person, user });
  if (!person.name) return refuse(400, 'Please say who the letter is to.');
  if (person.email ? !isEmail(person.email) : data.action === 'send') return refuse(400, "Please check the email address. It doesn't look right.");

  // A form sends the blocks as words.
  let blocks = data.blocks;
  if (isForm && blocks) {
    try {
      blocks = JSON.parse(blocks);
    } catch {
      return refuse(400, "That didn't arrive properly. Please try again.");
    }
  }
  if (blocks !== undefined) blocks = checkBlocks(blocks);
  if (typeof blocks === 'string') return refuse(400, blocks);
  const head = Object.hasOwn(HEADS, data.head || '') ? data.head : 'office';
  const text = blocks ? wordsOf(blocks) : typeof data.text === 'string' ? tidy(data.text) : '';
  if (text.trim().length < 10) return refuse(400, 'Please write a little more.');
  if (text.length > 12_000) return refuse(400, 'Please keep it under 12,000 characters.');
  const odd = await unprintable(text);
  if (odd.length) return refuse(400, `The letter can't print ${odd.slice(0, 5).join(' ')}. Please take ${odd.length > 1 ? 'them' : 'it'} out.`);

  let signature = null;
  if (data.signature) {
    const [, base64] = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(data.signature) || [];
    signature = base64 && Buffer.from(base64, 'base64');
    if (!signature || signature.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return refuse(400, "That signature didn't work. Please draw it again.");
  }

  let pdf;
  try {
    // A name with letters the font lacks still gets its letter.
    const strange = await unprintable(person.name);
    const name = [...person.name].filter((c) => !strange.includes(c)).join('').trim() || person.email;
    // An old letter opens with the day it was sent. One being sent is always today.
    const past = data.action === 'preview' && fresh ? Number(data.date) : 0;
    const date = past > Date.UTC(2025, 0) && past < Date.now() ? new Date(past) : new Date();
    pdf = await makeLetter({ ...person, name, text, blocks, head, signature, date });
  } catch (error) {
    console.error(`Letter: ${error.message}`);
    return refuse(500, "The letter couldn't be made. Try it without the signature or the pictures.");
  }
  if (data.action === 'preview') {
    return new Response(pdf, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'inline; filename="Letter.pdf"', 'Cache-Control': 'no-store' } });
  }
  if (data.action !== 'send') return refuse(400, 'Unknown action.');

  sent = sent.filter((time) => Date.now() - time < 3_600_000);
  if (sent.length >= 20) return refuse(429, "That's a lot of letters for one hour. Please try again later.");
  try {
    await send({ to: person, ...covering({ ...person, fresh, head }), keep: true, attachments: [{ name: 'Letter from Zak Farnworth.pdf', type: 'application/pdf', bytes: pdf }] });
  } catch (error) {
    console.error(error.message);
    return refuse(502, "It couldn't be sent just now. Your letter is still here, so please try again.");
  }
  sent.push(Date.now());
  return reply(200, { ok: true });
}
