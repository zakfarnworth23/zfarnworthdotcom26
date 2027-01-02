// Who a letter is "Dear" to, from the name on it.
const TITLED =
  /^(the\s+)?(((most|very|rt|right)\.?\s+)?(hon|honourable|rev|revd|reverend)|mr|mrs|ms|miss|mx|dr|doctor|prof|professor|cllr|councillor|sir|dame|lord|lady|baron|baroness|judge|captain|capt|major|colonel|col)\b/i;

/** "Sam" for Sam Jones, but a title is kept, with the whole name: "The Rt Hon Sam Jones". */
export function dearTo(name) {
  const whole = name.replace(/\s+/g, " ").trim();
  if (TITLED.test(whole)) return whole;
  const [first, second, third] = whole.split(" ");
  if (/^(and|&)$/i.test(second || "") && third) return `${first} and ${third}`;
  // A job or an organisation.
  if (/^the$/i.test(first)) return second ? "Sir or Madam" : "";
  return first.replace(/,$/, "");
}
