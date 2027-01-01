import { newsletter } from './issue.js';
import { seal } from './seal.js';

const { M365_CLIENT_SECRET: secret = '' } = process.env;
const YEARS = 5;

/**
 * A newsletter as one person's email, with their own ways to leave. `from` is
 * the site that has the picture of the office.
 */
export function toReader(site, issue, { email, name, confirmed }, from = site) {
  const mine = seal({ email }, { secret, purpose: 'newsletter leave', until: Date.now() + YEARS * 365 * 86_400_000 });
  return {
    to: { email },
    ...newsletter({ ...issue, name, from, confirmed, leave: `${site}/newsletter?leave=${mine}` }),
    automatic: true,
    headers: {
      'List-Unsubscribe': `<${site}/api/newsletter?leave=${mine}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };
}
