// The two emails the contact form sends. Email apps ignore most modern CSS, so
// they are laid out with tables and inline styles.
const escape = (text) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

const layout = ({ preview, title, body }) => `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#f5f5f7;">
<div style="display:none;max-height:0;overflow:hidden;">${preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f7;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#ffffff;">
<tr><td style="background:#0a3d8f;padding:26px 36px;${FONT};font-size:20px;font-weight:600;letter-spacing:-0.4px;"><a href="https://www.farnworth.org.uk" style="color:#ffffff;text-decoration:none;">Zak Farnworth</a></td></tr>
<tr><td style="padding:38px 36px 34px;${FONT};font-size:17px;line-height:1.55;color:#1d1d1f;">
<h1 style="margin:0 0 20px;font-size:30px;line-height:1.15;font-weight:600;letter-spacing:-0.9px;">${title}</h1>
${body}
</td></tr>
<tr><td style="border-top:1px solid #d2d2d7;padding:22px 36px 28px;${FONT};font-size:14px;line-height:1.5;color:#6e6e73;">The Official Portfolio of Zak Farnworth<br><a href="https://www.farnworth.org.uk" style="color:#0066cc;text-decoration:none;">www.farnworth.org.uk</a></td></tr>
</table></td></tr></table>
</body>
</html>`;

const p = (html) => `<p style="margin:0 0 18px;">${html}</p>`;

/**
 * Thanks the person who wrote. It repeats nothing they typed except a plain
 * first name, so the form can't be used to send someone else's words to a
 * stranger from this address.
 */
export function thanks({ name }) {
  const first = name.split(/\s+/)[0];
  const hello = /^[\p{L}'’-]{2,20}$/u.test(first) ? `Hello ${escape(first)},` : 'Hello,';
  return {
    subject: 'Thank you for your message',
    html: layout({
      preview: 'Your message has arrived, and I will reply as soon as I can.',
      title: 'Thank you for getting in touch.',
      body: [
        p(hello),
        p('Your message has arrived safely. I read everything myself, and I’ll reply as soon as I can.'),
        p('In the meantime, you’re welcome to have a look at my latest news.'),
        `<p style="margin:26px 0 30px;"><a href="https://www.farnworth.org.uk/news" style="display:inline-block;background:#0066cc;color:#ffffff;text-decoration:none;font-weight:500;padding:13px 26px;border-radius:99px;">See the latest</a></p>`,
        p('Kind regards,<br><strong>Zak Farnworth</strong>'),
        `<p style="margin:28px 0 0;font-size:14px;color:#6e6e73;">You’re getting this because someone used this email address on my website’s contact form. If that wasn’t you, you can ignore it.</p>`,
      ].join('\n'),
    }),
  };
}

/** Tells Zak about a new message. */
export function notice({ name, email, message }) {
  const row = (label, value) =>
    `<tr><td style="padding:10px 18px 10px 0;border-top:1px solid #d2d2d7;color:#6e6e73;vertical-align:top;">${label}</td><td style="padding:10px 0;border-top:1px solid #d2d2d7;">${value}</td></tr>`;
  return {
    subject: `Website message from ${name}`,
    html: layout({
      preview: escape(message.slice(0, 120)),
      title: 'New message.',
      body: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:16px;margin-bottom:22px;">${row('From', escape(name))}${row('Email', `<a href="mailto:${escape(email)}" style="color:#0066cc;">${escape(email)}</a>`)}</table>
<div style="white-space:pre-wrap;word-break:break-word;">${escape(message)}</div>
<p style="margin:28px 0 0;font-size:14px;color:#6e6e73;">Press Reply to answer ${escape(name)} directly.</p>`,
    }),
  };
}
