// The newsletter's list. It is a folder of contacts, "Newsletter", in the site's
// own mailbox, so that nobody else holds it. Each has an email address, when it
// was confirmed, and which newsletter it was last sent.
import { ask, MAILBOX } from './mail.js';

const FOLDER = 'Newsletter';
const quote = (text) => `'${text.replace(/'/g, "''")}'`;

let folder;
async function folderId() {
  if (folder) return folder;
  const found = await ask('GET', `${MAILBOX}/contactFolders?$filter=${encodeURIComponent(`displayName eq ${quote(FOLDER)}`)}&$select=id`);
  folder = found.value[0]?.id || (await ask('POST', `${MAILBOX}/contactFolders`, { displayName: FOLDER })).id;
  return folder;
}

function read({ id, emailAddresses, personalNotes }) {
  let notes = {};
  try {
    notes = JSON.parse(personalNotes);
  } catch {
    // Added by hand: there is no record of consent, so it is never written to.
  }
  return { id, email: (emailAddresses?.[0]?.address || '').toLowerCase(), confirmed: notes.confirmed || null, last: notes.last || null };
}
const write = ({ email, confirmed, last }) => ({
  displayName: email,
  emailAddresses: [{ address: email, name: email }],
  personalNotes: JSON.stringify({ confirmed, ...(last && { last }) }),
});

/** Everyone who has confirmed, oldest first. */
export async function subscribers() {
  const people = new Map();
  let next = `${MAILBOX}/contactFolders/${await folderId()}/contacts?$top=100&$select=id,emailAddresses,personalNotes`;
  while (next) {
    const page = await ask('GET', next);
    page.value.map(read).filter(({ email, confirmed }) => email && confirmed).forEach((person) => people.set(person.email, person));
    next = page['@odata.nextLink'];
  }
  return [...people.values()].sort((a, b) => a.confirmed.localeCompare(b.confirmed));
}

const find = async (email) =>
  (await ask('GET', `${MAILBOX}/contactFolders/${await folderId()}/contacts?$filter=${encodeURIComponent(`emailAddresses/any(a:a/address eq ${quote(email)})`)}&$select=id,emailAddresses,personalNotes`)).value.map(read);

export async function subscribe(email) {
  if ((await find(email)).some(({ confirmed }) => confirmed)) return;
  await ask('POST', `${MAILBOX}/contactFolders/${await folderId()}/contacts`, write({ email, confirmed: new Date().toISOString() }));
}

/** Deletes everything held about an address. Fine if there is nothing. */
export async function unsubscribe(email) {
  for (const { id } of await find(email)) {
    // For good, rather than into the mailbox's Deleted Items.
    await ask('POST', `${MAILBOX}/contacts/${id}/permanentDelete`).catch(() => ask('DELETE', `${MAILBOX}/contacts/${id}`));
  }
}

export const markSent = (person, last) => ask('PATCH', `${MAILBOX}/contacts/${person.id}`, { personalNotes: write({ ...person, last }).personalNotes });
