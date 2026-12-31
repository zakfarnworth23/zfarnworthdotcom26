// Replies to a contact form message with a letter. The link in the email that
// Zak gets says who it is for, and can write to nobody else. Zak also has to be
// signed in with Microsoft (api/signin.js).
import { covering } from '../build/email.js';
import { makeLetter, openLink, unprintable } from '../build/letter.js';
import { send } from '../build/mail.js';
import { plainPage } from '../build/page.js';
import { cookieIn, unseal } from '../build/seal.js';
import { canSendMail } from '../build/site.js';

const { M365_CLIENT_SECRET: secret = '', LETTER_USER: allowed = '' } = process.env;
const reply = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

// Slows down a burst while this copy of the function stays awake.
let sent = [];

export async function POST(request) {
  // "See the PDF" is an ordinary form that opens in a new tab, as browsers differ
  // over showing a PDF any other way. What goes wrong there is shown as a page.
  const isForm = (request.headers.get('content-type') || '').startsWith('application/x-www-form-urlencoded');
  const refuse = (status, error, more) => (isForm ? plainPage(status, error) : reply(status, { ok: false, error, ...more }));

  if (!canSendMail || !allowed) return refuse(503, "Email isn't set up for this site yet.");
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!origin || new URL(origin).host !== host) return refuse(403, 'Please use the page on the website.');

  // Checked against the setting each time, so that changing it takes effect at once.
  const session = unseal(cookieIn(request, 'letter-session'), { secret, purpose: 'letter session' });
  if (!session || session.user !== allowed) return refuse(401, 'Please sign in first. Close this tab and refresh the letter.', { signIn: true });

  const body = await request.text();
  if (body.length > 2_000_000) return refuse(413, 'That signature is too large. Please draw it, or use a smaller photo.');
  let data;
  try {
    data = (isForm ? { ...Object.fromEntries(new URLSearchParams(body)), action: 'preview' } : JSON.parse(body)) || {};
  } catch {
    return refuse(400, "That didn't arrive properly. Please try again.");
  }
  if (data.action === 'leave') {
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store', 'Set-Cookie': 'letter-session=; Path=/api/letter; Max-Age=0; HttpOnly; Secure; SameSite=Strict' } });
  }
  const person = openLink(data.to, secret);
  if (!person) return refuse(403, 'This link has run out, or is incomplete. Open it again from the email, or reply by email instead.');
  if (data.action === 'open') return reply(200, { ok: true, ...person, user: session.user });

  const text = typeof data.text === 'string' ? data.text.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').replace(/[\u0000-\u0009\u000b-\u001f\u200b-\u200d\ufe0f]/g, '').trim() : '';
  if (text.length < 10) return refuse(400, 'Please write a little more.');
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
    pdf = await makeLetter({ ...person, name, text, signature });
  } catch (error) {
    console.error(`Letter: ${error.message}`);
    return refuse(500, "The letter couldn't be made. Try it without the signature.");
  }
  if (data.action === 'preview') {
    return new Response(pdf, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'inline; filename="Letter.pdf"', 'Cache-Control': 'no-store' } });
  }
  if (data.action !== 'send') return refuse(400, 'Unknown action.');

  sent = sent.filter((time) => Date.now() - time < 3_600_000);
  if (sent.length >= 20) return refuse(429, "That's a lot of letters for one hour. Please try again later.");
  try {
    await send({ to: person, ...covering(person), keep: true, attachments: [{ name: 'Letter from Zak Farnworth.pdf', type: 'application/pdf', bytes: pdf }] });
  } catch (error) {
    console.error(error.message);
    return refuse(502, "It couldn't be sent just now. Your letter is still here, so please try again.");
  }
  sent.push(Date.now());
  return reply(200, { ok: true });
}
