// The newsletter's list. It is a folder of contacts, "Newsletter", in the site's
// own mailbox, so that nobody else holds it. Each has an email address, when it
// was confirmed, which newsletter it was last sent, and a first name if one was
// given.
import { ask, MAILBOX } from './mail.js';

const FOLDER = 'Newsletter';
const quote = (text) => `'${text.replace(/'/g, "''")}'`;

const folders = {};
export async function folderId(name = FOLDER) {
  if (folders[name]) return folders[name];
  const found = await ask('GET', `${MAILBOX}/contactFolders?$filter=${encodeURIComponent(`displayName eq ${quote(name)}`)}&$select=id`);
  folders[name] = found.value[0]?.id || (await ask('POST', `${MAILBOX}/contactFolders`, { displayName: name })).id;
  return folders[name];
}

function read({ id, emailAddresses, personalNotes }) {
  let notes = {};
  try {
    notes = JSON.parse(personalNotes);
  } catch {
    // Added by hand: there is no record of consent, so it is never written to.
  }
  return { id, email: (emailAddresses?.[0]?.address || '').toLowerCase(), confirmed: notes.confirmed || null, last: notes.last || null, name: notes.name || null };
}
const write = ({ email, confirmed, last, name }) => ({
  displayName: email,
  emailAddresses: [{ address: email, name: email }],
  personalNotes: JSON.stringify({ confirmed, ...(last && { last }), ...(name && { name }) }),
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

/**
 * Adds someone who has confirmed, and returns their entry. Signing up again is
 * how to add a name, or change it.
 */
export async function subscribe(email, name) {
  const known = (await find(email)).find(({ confirmed }) => confirmed);
  if (known) {
    const now = { ...known, name: name || known.name };
    if (now.name !== known.name) await ask('PATCH', `${MAILBOX}/contacts/${known.id}`, { personalNotes: write(now).personalNotes });
    return now;
  }
  return read(await ask('POST', `${MAILBOX}/contactFolders/${await folderId()}/contacts`, write({ email, name, confirmed: new Date().toISOString() })));
}

/** Deletes everything held about an address. Fine if there is nothing. */
export async function unsubscribe(email) {
  for (const { id } of await find(email)) {
    // For good, rather than into the mailbox's Deleted Items.
    await ask('POST', `${MAILBOX}/contacts/${id}/permanentDelete`).catch(() => ask('DELETE', `${MAILBOX}/contacts/${id}`));
  }
}

export const markSent = (person, last) => ask('PATCH', `${MAILBOX}/contacts/${person.id}`, { personalNotes: write({ ...person, last }).personalNotes });
