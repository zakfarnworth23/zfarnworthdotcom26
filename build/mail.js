// The one mailbox the site may use, through Microsoft Graph.
const {
  M365_TENANT_ID: tenant,
  M365_CLIENT_ID: client,
  M365_CLIENT_SECRET: secret = '',
  M365_MAILBOX: mailbox,
  M365_LOGIN_URL: login = 'https://login.microsoftonline.com',
  M365_GRAPH_URL: graph = 'https://graph.microsoft.com/v1.0',
} = process.env;

let access = { token: '', until: 0 };
async function getToken() {
  if (access.until > Date.now()) return access.token;
  const response = await fetch(`${login}/${tenant}/oauth2/v2.0/token`, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: client,
      client_secret: secret,
      grant_type: 'client_credentials',
      scope: 'https://graph.microsoft.com/.default',
    }),
    signal: AbortSignal.timeout(8000),
  });
  const data = await response.json().catch(() => ({}));
  // Only the error's code is logged: never the secret or anyone's message.
  if (!response.ok) throw new Error(`Microsoft sign-in: ${response.status} ${data.error || ''} ${data.error_codes || ''}`);
  access = { token: data.access_token, until: Date.now() + (data.expires_in - 300) * 1000 };
  return access.token;
}

/** The start of every address in the mailbox. */
export const MAILBOX = `/users/${encodeURIComponent(mailbox)}`;

/** Asks Microsoft Graph for something. An error has its `status` and `wait`. */
export async function ask(method, path, body) {
  // The next page of a long list comes as a whole address.
  const address = path.startsWith(`${graph}/`) ? path : `${graph}${path}`;
  const response = await fetch(address, {
    method,
    headers: { Authorization: `Bearer ${await getToken()}`, ...(body && { 'Content-Type': 'application/json' }) },
    ...(body && { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(10000),
  });
  const data = await response.json().catch(() => ({}));
  if (response.ok) return data;
  if (response.status === 401) access = { token: '', until: 0 };
  const error = new Error(`Microsoft Graph: ${response.status} ${data.error?.code || ''}`);
  throw Object.assign(error, { status: response.status, wait: Number(response.headers.get('retry-after')) || 0 });
}

// Microsoft only takes headers that start with "X-" in the ordinary way. Others,
// such as the ones for unsubscribing, go in as properties of the message.
const property = ([name, value]) => ({ id: `String {00020386-0000-0000-C000-000000000046} Name ${name}`, value });

/**
 * `attachments` are { name, type, bytes }, or with `data` in base64 instead.
 * A `cid` puts one inside the message. `keep` leaves a copy in Sent Items.
 */
export async function send({ to, replyTo, subject, html, keep, automatic, attachments = [], headers = {} }) {
  const person = ({ email, name }) => ({ emailAddress: { address: email, ...(name && { name }) } });
  await ask('POST', `${MAILBOX}/sendMail`, {
    message: {
      subject,
      body: { contentType: 'HTML', content: html },
      toRecipients: [person(to)],
      ...(replyTo && { replyTo: [person(replyTo)] }),
      ...(attachments.length && {
        attachments: attachments.map(({ name, type, bytes, data, cid }) => ({
          '@odata.type': '#microsoft.graph.fileAttachment',
          name,
          contentType: type,
          contentBytes: data || bytes.toString('base64'),
          // Shown inside the email, rather than underneath it.
          ...(cid && { isInline: true, contentId: cid }),
        })),
      }),
      // Asks other mail systems not to send an out-of-office back.
      ...(automatic && { internetMessageHeaders: [{ name: 'X-Auto-Response-Suppress', value: 'All' }] }),
      ...(Object.keys(headers).length && { singleValueExtendedProperties: Object.entries(headers).map(property) }),
    },
    saveToSentItems: Boolean(keep),
  });
}
