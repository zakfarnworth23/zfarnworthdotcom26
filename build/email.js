// The two emails the contact form sends. Email apps ignore most modern CSS, so
// they are laid out with tables and inline styles.
const escape = (text) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

const SITE = 'https://www.farnworth.org.uk';
const link = (href, text, style = '') => `<a href="${escape(href)}" style="color:#0066cc;text-decoration:none;${style}">${text}</a>`;

// A row across the card, with the same margins as the others.
const row = (html, style = '') => `<tr><td class="pad" style="padding:0 44px;${FONT};color:#1d1d1f;${style}">${html}</td></tr>`;

// A rounded button.
const pill = (href, words) =>
  `<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#0066cc;border-radius:99px;padding:14px 28px;${FONT};font-size:16px;font-weight:500;">${link(href, words, 'color:#ffffff;')}</td></tr></table>`;

// The name at the top, as on the letters.
const office = (aside = '') =>
  row(
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="border-left:4px solid #2f89c3;padding-left:9px;font-family:Montserrat,${FONT.slice(12)};font-size:18px;line-height:1.3;font-weight:700;letter-spacing:0.03em;color:#000000;">Office of Zak Farnworth</td><td align="right" style="${FONT};font-size:14px;color:#6e6e73;">${aside}</td></tr></table>`,
    'padding-top:28px;'
  );

const layout = ({ preview, title, rows }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<title>${title}</title>
<style>@media (max-width:520px){.pad{padding-left:24px!important;padding-right:24px!important}.big{font-size:42px!important}.half{display:block!important;width:100%!important;padding:0 0 26px!important}}</style>
</head>
<body style="margin:0;padding:0;background:#e8e8ed;">
<div style="display:none;max-height:0;overflow:hidden;">${preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e8e8ed;"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="width:100%;max-width:640px;background:#ffffff;">
${rows.join('\n')}
${row(
  `<div style="border-top:1px solid #424245;padding-top:22px;">${link(SITE, 'www.farnworth.org.uk', 'color:#ffffff;')} &nbsp;&nbsp; ${link('https://linkedin.com/in/zakfarnworth', 'LinkedIn', 'color:#ffffff;')} &nbsp;&nbsp; ${link('https://github.com/zakfarnworth23', 'GitHub', 'color:#ffffff;')}</div>`,
  'background:#000000;padding-top:0;padding-bottom:34px;font-size:15px;line-height:1.5;'
)}
</table></td></tr></table>
</body>
</html>`;

const day = (post) => {
  const when = (time, options) => new Date(time).toLocaleString('en-GB', { timeZone: 'Europe/London', ...options });
  return Date.parse(post.opens) > Date.now()
    ? `Opens ${when(post.opens, { dateStyle: 'long', timeStyle: 'short' })}`
    : when(`${post.date}T12:00:00Z`, { dateStyle: 'long' });
};

const picture = (post, width) =>
  post.image
    ? `<a href="${escape(post.url)}"><img src="${escape(post.image)}" width="${width}" alt="${escape(post.alt || '')}" style="display:block;width:100%;height:auto;border:0;"></a>`
    : '';

function story(post, { width, size, summary }) {
  return `${picture(post, width)}
<div style="padding-top:18px;font-size:${size}px;line-height:1.16;font-weight:600;letter-spacing:-0.03em;">${link(post.url, escape(post.title), 'color:#1d1d1f;')}</div>
${summary && post.summary ? `<div style="padding-top:10px;font-size:17px;line-height:1.5;color:#424245;">${escape(post.summary)}</div>` : ''}
<div style="padding-top:10px;font-size:14px;color:#6e6e73;">${day(post)}</div>`;
}

/**
 * Thanks the person who wrote, with the newest posts underneath. It repeats
 * nothing they typed except a plain first name, so the form can't be used to
 * send someone else's words to a stranger from this address.
 */
export function thanks({ name }, posts = []) {
  const first = name.split(/\s+/)[0];
  const known = /^[\p{L}'’-]{2,20}$/u.test(first) ? escape(first) : '';
  const [lead, ...others] = posts.slice(0, 3);
  const rows = [
    row(link(SITE, 'Zak Farnworth', 'color:#ffffff;'), 'background:#0a3d8f;padding-top:26px;font-size:17px;font-weight:600;letter-spacing:-0.02em;'),
    row(
      `<h1 class="big" style="margin:0;font-size:58px;line-height:1.02;font-weight:600;letter-spacing:-0.045em;color:#ffffff;">Thank you${known ? `,<br>${known}` : ''}.</h1>`,
      'background:#0a3d8f;padding-top:74px;padding-bottom:44px;'
    ),
    row(
      `<p style="margin:0 0 18px;font-size:23px;line-height:1.4;font-weight:500;letter-spacing:-0.015em;">Your message has arrived safely.</p>
<p style="margin:0 0 26px;font-size:17px;line-height:1.6;color:#424245;">I read every one myself, and I’ll reply as soon as I can.</p>
<p style="margin:0;font-size:17px;line-height:1.6;">Kind regards,<br><strong>Zak Farnworth</strong></p>`,
      'padding-top:40px;padding-bottom:46px;'
    ),
  ];
  if (lead) {
    rows.push(
      row('While you wait.', 'background:#f5f5f7;padding-top:42px;padding-bottom:24px;font-size:32px;font-weight:600;letter-spacing:-0.035em;'),
      row(story(lead, { width: 552, size: 28, summary: true }), 'background:#f5f5f7;padding-bottom:34px;')
    );
    if (others.length) {
      const cells = others.map((post, i) => `<td class="half" width="50%" valign="top" style="padding:0 ${i ? '0 0 12px' : '12px 0 0'};">${story(post, { width: 264, size: 20 })}</td>`);
      rows.push(row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${cells.join('')}${others.length === 1 ? '<td class="half" width="50%"></td>' : ''}</tr></table>`, 'background:#f5f5f7;padding-bottom:26px;'));
    }
    rows.push(
      row(
        pill(`${SITE}/news`, 'See all news'),
        'background:#f5f5f7;padding-top:6px;padding-bottom:46px;'
      )
    );
  }
  rows.push(
    row(
      'You’re getting this because someone used your email address on my website’s contact form. If that wasn’t you, you can ignore it.',
      'background:#000000;color:#a1a1a6;padding-top:32px;padding-bottom:24px;font-size:14px;line-height:1.5;'
    )
  );
  return {
    subject: 'Thank you for your message',
    html: layout({ preview: 'Your message has arrived, and I’ll reply as soon as I can.', title: 'Thank you', rows }),
  };
}

/** Tells Zak about a new message. */
export function notice({ name, email, message, letter }) {
  return {
    subject: `Website message from ${name}`,
    html: layout({
      preview: escape(message.slice(0, 120)),
      title: 'New message',
      rows: [
        row(`<h1 class="big" style="margin:0;font-size:40px;line-height:1.06;font-weight:600;letter-spacing:-0.04em;color:#ffffff;word-break:break-word;">${escape(name)}</h1><div style="padding-top:12px;font-size:17px;">${link(`mailto:${email}`, escape(email), 'color:#dbe6fb;')}</div>`, 'background:#0a3d8f;padding-top:44px;padding-bottom:36px;'),
        row(`<div style="font-size:18px;line-height:1.6;white-space:pre-wrap;word-break:break-word;">${escape(message)}</div>`, `padding-top:38px;padding-bottom:${letter ? 30 : 42}px;`),
        ...(letter
          ? [
              row(
                `${pill(letter, 'Reply with a letter')}<div style="padding-top:16px;font-size:14px;line-height:1.5;color:#6e6e73;">This button works for 30 days, and asks you to sign in with Microsoft.</div>`,
                'padding-bottom:42px;'
              ),
            ]
          : []),
        row(`${letter ? 'Or press' : 'Press'} Reply to answer ${escape(name)} by email.`, 'background:#000000;color:#a1a1a6;padding-top:28px;padding-bottom:22px;font-size:14px;'),
      ],
    }),
  };
}

/** Goes with a letter, which is attached as a PDF. */
export function covering({ name }) {
  return {
    subject: 'A letter from Zak Farnworth',
    html: layout({
      preview: 'Your letter is attached as a PDF.',
      title: 'A letter from Zak Farnworth',
      rows: [
        row(link(SITE, 'Office of Zak Farnworth', 'color:#1d1d1f;'), 'border-left:5px solid #2f89c3;padding-top:26px;padding-bottom:26px;font-size:19px;font-weight:700;letter-spacing:0.02em;'),
        row(
          `<p style="margin:0 0 18px;">Dear ${escape(name)},</p>
<p style="margin:0 0 18px;">Thank you for your message. My reply is attached as a letter, which opens as a PDF.</p>
<p style="margin:0;">Kind regards,<br><strong>Zak Farnworth</strong></p>`,
          'padding-top:20px;padding-bottom:44px;font-size:17px;line-height:1.6;'
        ),
        row('You can answer by replying to this email.', 'background:#000000;color:#a1a1a6;padding-top:28px;padding-bottom:22px;font-size:14px;'),
      ],
    }),
  };
}

/** Asks someone to confirm that they want the newsletter. */
export function confirmation({ link: href }) {
  return {
    subject: 'Please confirm: Zak Farnworth’s newsletter',
    html: layout({
      preview: 'Press the button to say yes.',
      title: 'Is this you?',
      rows: [
        office(),
        row('<h1 class="big" style="margin:0;font-size:46px;line-height:1.05;font-weight:600;letter-spacing:-0.045em;">Is this you?</h1>', 'padding-top:44px;'),
        row('Someone asked for my newsletter to be sent to this address. Press the button to say yes.', 'padding-top:20px;padding-bottom:28px;font-size:18px;line-height:1.55;'),
        row(pill(href, 'Yes, subscribe me'), 'padding-bottom:26px;'),
        row('If it wasn’t you, do nothing. Your address isn’t kept, and the button stops working in 48 hours.', 'padding-bottom:44px;font-size:14px;line-height:1.55;color:#6e6e73;'),
        row(`${link(`${SITE}/privacy`, 'Privacy', 'color:#ffffff;')}`, 'background:#000000;padding-top:28px;padding-bottom:22px;font-size:14px;'),
      ],
    }),
  };
}

const paragraphs = (text, style) =>
  text.trim().split(/\n{2,}/).map((part) => `<p style="margin:0 0 16px;${style}">${escape(part).replace(/\n/g, '<br>')}</p>`).join('');

/**
 * The newsletter. `posts` come from the site's own list, the first one large.
 * `leave` is the reader's own link for unsubscribing.
 */
export function newsletter({ heading, intro, posts = [], confirmed, leave, date = new Date() }) {
  const on = (time) => new Date(time).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'Europe/London' });
  const month = date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'Europe/London' });
  const [lead, ...others] = posts;
  const rows = [
    office(month),
    row(`<h1 class="big" style="margin:0;font-size:56px;line-height:1.03;font-weight:600;letter-spacing:-0.045em;word-break:break-word;">${escape(heading)}</h1>`, 'padding-top:48px;'),
    row(paragraphs(intro, 'font-size:18px;line-height:1.6;'), 'padding-top:22px;padding-bottom:22px;'),
  ];
  if (lead) rows.push(row(story(lead, { width: 552, size: 28, summary: true }), 'padding-bottom:38px;'));
  for (let i = 0; i < others.length; i += 2) {
    const pair = others.slice(i, i + 2);
    const cells = pair.map((post, at) => `<td class="half" width="50%" valign="top" style="padding:0 ${at ? '0 0 12px' : '12px 0 0'};">${story(post, { width: 264, size: 20 })}</td>`);
    rows.push(row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${cells.join('')}${pair.length === 1 ? '<td class="half" width="50%"></td>' : ''}</tr></table>`, 'padding-bottom:34px;'));
  }
  rows.push(
    row(
      `${confirmed ? `You asked for this newsletter on ${on(confirmed)}.<br>` : ''}${link(leave, 'Unsubscribe', 'color:#ffffff;text-decoration:underline;')} &nbsp;&nbsp; ${link(`${SITE}/privacy`, 'Privacy', 'color:#ffffff;text-decoration:underline;')}<br>From Zak Farnworth, contact@farnworth.org.uk`,
      'background:#000000;color:#a1a1a6;padding-top:32px;padding-bottom:24px;font-size:14px;line-height:1.75;'
    )
  );
  return { subject: heading, html: layout({ preview: escape(intro.slice(0, 120)), title: escape(heading), rows }) };
}
