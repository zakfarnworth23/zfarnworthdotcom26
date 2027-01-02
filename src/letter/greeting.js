// Who a letter is "Dear" to, from the whole name on it.
const STYLES = /^(the\s+)?((most|very|rt|right)\.?\s+)?(hon|honourable|rev|revd|reverend)\b\.?\s*/i;
const WITH_SURNAME = /^(mr|mrs|ms|miss|mx|dr|doctor|prof|professor|cllr|councillor|lord|lady|baroness|baron|judge|captain|capt|major|colonel|col|rev|revd|reverend)\.?$/i;
const WITH_FIRST_NAME = /^(sir|dame)\.?$/i;
// Letters after a name, such as MP or OBE.
const LETTERS = /^([A-Z]{2,6}|PhD|MSc|BSc|DPhil|MPhil|Esq)\.?$/;

/** "Sam" for Sam Jones, "Dr Jones" for Dr Sam Jones, and "Zak" for The Rt Hon Zak Farnworth. */
export function dearTo(name) {
  let rest = name.replace(/,/g, " ").replace(/\s+/g, " ").trim();
  const [, , , , style] = rest.match(STYLES) || [];
  const church = /^rev/i.test(style || "");
  const after = rest.replace(STYLES, "").trim();
  if (after) rest = church && !/^(dr|prof|canon)\b/i.test(after) ? `Rev ${after}` : after;
  const words = rest.split(" ");
  if (/^the$/i.test(words[0]) && (WITH_SURNAME.test(words[1]) || WITH_FIRST_NAME.test(words[1]))) words.shift();
  while (words.length > 2 && LETTERS.test(words.at(-1))) words.pop();
  const [first, second] = words;
  // "Mr and Mrs Jones", or "Sam and Priya Jones".
  if (/^(and|&)$/i.test(second || "") && words[2]) {
    return WITH_SURNAME.test(first) ? words.join(" ") : `${first} and ${words[2]}`;
  }
  // A job or an organisation.
  if (/^the$/i.test(first)) return words.length > 1 ? "Sir or Madam" : "";
  if (words.length > 1 && WITH_FIRST_NAME.test(first)) return `${first} ${second}`;
  if (words.length > 1 && WITH_SURNAME.test(first)) {
    // Surnames such as "van Dyke" and "de la Cruz" stay whole.
    const from = words.findIndex((word, at) => at > 1 && /^(van|von|de|da|di|du|del|della|la|le|bin|al|ter|ten|st)$/i.test(word));
    return `${first} ${words.slice(from > 0 ? from : -1).join(" ")}`;
  }
  return first;
}
