// Sends email from the one mailbox the site may use, through Microsoft Graph.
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

/** `attachments` are { name, type, bytes }. `keep` leaves a copy in Sent Items. */
export async function send({ to, replyTo, subject, html, keep, automatic, attachments = [] }) {
  const person = ({ email, name }) => ({ emailAddress: { address: email, ...(name && { name }) } });
  const response = await fetch(`${graph}/users/${encodeURIComponent(mailbox)}/sendMail`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: {
        subject,
        body: { contentType: 'HTML', content: html },
        toRecipients: [person(to)],
        ...(replyTo && { replyTo: [person(replyTo)] }),
        ...(attachments.length && {
          attachments: attachments.map(({ name, type, bytes }) => ({
            '@odata.type': '#microsoft.graph.fileAttachment',
            name,
            contentType: type,
            contentBytes: bytes.toString('base64'),
          })),
        }),
        // Asks other mail systems not to send an out-of-office back.
        ...(automatic && { internetMessageHeaders: [{ name: 'X-Auto-Response-Suppress', value: 'All' }] }),
      },
      saveToSentItems: keep,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (response.ok) return;
  const { error } = await response.json().catch(() => ({}));
  if (response.status === 401) access = { token: '', until: 0 };
  throw new Error(`Microsoft Graph: ${response.status} ${error?.code || ''}`);
}
