// The newsletter that was last sent, kept so that people who join later in the
// same month get it too. It has a contacts folder of its own in the site's
// mailbox, beside the list, which is the only place the site may write to. It is
// split over several entries, as it can have pictures, and holds nobody's details.
import { createHash } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { ask, MAILBOX } from './mail.js';
import { folderId } from './subscribers.js';

const FOLDER = 'Newsletter - latest';
const SIZE = 60_000;
const here = async (rest = '') => `${MAILBOX}/contactFolders/${await folderId(FOLDER)}/contacts${rest}`;

/** Names a newsletter by what is in it, so that nobody is sent the same one twice. */
export const markOf = (issue) => createHash('sha256').update(JSON.stringify(issue)).digest('hex').slice(0, 20);

const monthOf = (time) => new Date(time).toLocaleDateString('en-GB', { month: 'numeric', year: 'numeric', timeZone: 'Europe/London' });
export const isThisMonth = (time) => monthOf(time) === monthOf(Date.now());

// An entry is named "mark time number count", with the subject as its company.
async function parts(fields) {
  const all = [];
  let next = await here(`?$top=100&$select=id,displayName,companyName${fields}`);
  while (next) {
    const page = await ask('GET', next);
    all.push(...page.value);
    next = page['@odata.nextLink'];
  }
  return all.map(({ id, displayName, companyName, personalNotes }) => {
    const [mark, time, number, count] = (displayName || '').split(' ');
    return { id, mark, time: Number(time), number: Number(number), count: Number(count), subject: companyName, text: personalNotes };
  });
}
// The newest one that is all there.
function newest(all) {
  const whole = all.filter(({ number, time }) => number === 1 && time).sort((a, b) => b.time - a.time);
  for (const { mark, time, count, subject } of whole) {
    const mine = all.filter((part) => part.mark === mark && part.time === time).sort((a, b) => a.number - b.number);
    if (mine.length === count) return { mark, time, subject, mine };
  }
  return null;
}
// A few at a time, as Microsoft allows four requests at once for a mailbox.
async function each(list, work) {
  for (let at = 0; at < list.length; at += 3) await Promise.all(list.slice(at, at + 3).map(work));
}
const erase = (old) =>
  each(old, ({ id }) => ask('POST', `${MAILBOX}/contacts/${id}/permanentDelete`).catch(() => ask('DELETE', `${MAILBOX}/contacts/${id}`)));

/** Which one is kept, without its contents: { subject, time }, or null. */
export async function keptIssue() {
  const found = newest(await parts(''));
  return found && { subject: found.subject, time: found.time };
}

/** The one to send to somebody who has just joined, or null. */
export async function issueForNow() {
  const found = newest(await parts(''));
  if (!found || !isThisMonth(found.time)) return null;
  const whole = newest(await parts(',personalNotes'));
  const packed = whole.mine.map(({ text }) => text.trim()).join('');
  return { mark: whole.mark, issue: JSON.parse(gunzipSync(Buffer.from(packed, 'base64')).toString()) };
}

/** Keeps a newsletter in place of the one before. Throws if it isn't all there. */
export async function keepIssue(issue, mark) {
  const old = await parts('');
  const packed = gzipSync(JSON.stringify(issue)).toString('base64');
  const pieces = packed.match(new RegExp(`.{1,${SIZE}}`, 'gs'));
  const time = Date.now();
  const address = await here();
  await each(pieces.map((text, at) => ({ text, at })), ({ text, at }) =>
    ask('POST', address, { displayName: `${mark} ${time} ${at + 1} ${pieces.length}`, companyName: issue.subject, personalNotes: text })
  );
  const back = (await parts(',personalNotes')).filter((part) => part.mark === mark && part.time === time).sort((a, b) => a.number - b.number);
  if (back.map(({ text }) => (text || '').trim()).join('') !== packed) {
    await erase(back);
    throw new Error('The newsletter was not kept whole');
  }
  await erase(old);
  return { subject: issue.subject, time };
}

export const forgetIssue = async () => erase(await parts(''));
