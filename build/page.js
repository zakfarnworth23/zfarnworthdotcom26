/** A page with a few words on it, for when something has gone wrong. */
export const plainPage = (status, words, headers = {}) =>
  new Response(
    `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Zak Farnworth</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;font:500 21px/1.5 -apple-system,'Segoe UI',sans-serif;background:#050b18;color:#fff"><p style="max-width:26em;padding:24px;text-align:center">${words.replace(/[<>&]/g, '')}</p></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...headers } }
  );
