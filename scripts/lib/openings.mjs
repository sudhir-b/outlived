// Reads the birth and death dates out of the first lines of a Wikipedia article, to check Wikidata's against:
// "Isaac Newton (4 January 1643 [O.S. 25 December 1642] – 31 March 1727 [O.S. 20 March 1726]) was an English ..."

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MONTH = "(January|February|March|April|May|June|July|August|September|October|November|December)";
const DAY = "(\\d{1,2})(?:(?:\\s*[/–-]\\s*|\\s+or\\s+)\\d{1,2})?(?:st|nd|rd|th)?"; // "20/21 July", "12 or 13 July": the first is kept, and marked unsure
const YEAR = "(?:(AD|CE)\\s*)?(\\d{1,4})(s?)(\\/\\d{1,4})?(?:\\s*(BCE?|AD|CE)\\b)?";
const FORMS = [
  new RegExp(`(?<!\\d\\/?)${DAY}\\s+(?:of\\s+)?${MONTH},?\\s+${YEAR}`, "gi"),
  new RegExp(`\\b${MONTH}\\s+${DAY},?\\s+${YEAR}`, "gi"),
  new RegExp(`\\b${MONTH},?\\s+${YEAR}`, "gi"),
  new RegExp(`(?<![\\d,.])${YEAR}(?![\\d,.]*\\d)(?!\\s+${MONTH})`, "gi"),
];

function mentions(text) {
  const found = [];
  const taken = (i, j) => found.some((f) => i < f.end && j > f.at);
  FORMS.forEach((re, form) => {
    for (const m of text.matchAll(re)) {
      const at = m.index, end = at + m[0].length;
      if (taken(at, end)) continue;
      const [a, b] = m.slice(1);
      const day = form === 0 ? a : form === 1 ? b : null, month = form === 0 ? b : form < 3 ? a : null;
      let [pre, year, decade, either, post] = m.slice(form < 2 ? 3 : form === 2 ? 2 : 1);
      const era = /^BC/i.test(post ?? "") ? "BC" : pre || post ? "AD" : null;
      const lead = text.slice(Math.max(0, at - 40), at);
      // "30 October / 9 November 1683" gives both calendars, the new one last.
      const pair = form < 2 && new RegExp(`(\\d{1,2} ${MONTH}|${MONTH} \\d{1,2})( \\d{3,4})?\\s*\\/\\s*$`, "i").test(lead);
      // "between 25 August and 31 October 1451" is a range, however exact it looks.
      if (/\bbetween\b[^–;()]*$/i.test(lead)) { found.push({ at, end, y: Number(year), m: null, d: null, era, unsure: true }); continue; }
      // "4 February 1747/8" isn't in doubt: the year began in March, so it was still 1747 there and is 1748 to us.
      const later = Number(year.slice(0, 1 - (either ?? "").length || undefined) + (either ?? "").slice(1));
      const dual = !!day && !!either && later === Number(year) + 1 && MONTHS.indexOf(month.toLowerCase()) < 3;
      if (dual) either = undefined;
      found.push({ pair,
        at, end, y: dual ? later : Number(year), decade: !!decade, m: month ? MONTHS.indexOf(month.toLowerCase()) + 1 : null, d: day ? Number(day) : null, era,
        unsure: !!either || /(\bc\.|\bca\.|circa|about|around|before|after|between|or|possibly|probably|\?)\s*$/i.test(lead) || /\d\s*(\/|–|-|or)\s*\d{1,2}\s+[a-z]/i.test(m[0]),
      });
    }
  });
  return found.sort((x, y) => x.at - y.at);
}

/** Whether it reads as if they're still alive: "Judi Dench (born 9 December 1934) is ...". Wikidata has got that wrong. */
export function soundsAlive(opening) {
  const start = opening.slice(0, 500);
  return !readSpan(opening) && /[(;,]\s*born\s+[^()–]*\d{4}/i.test(start) && !/\b(died|was)\b/i.test(start.replace(/\bwas born\b/gi, ""));
}

/**
 * The first "birth – death" in the text, as { b, d }, or null if there isn't one. In each, m and d are null where it
 * only gives a year (y too, where it only says when they died), `decade` marks "1320s", and `style` is "new" or "old" where it says which calendar it's using.
 */
export function readSpan(opening) {
  const styles = [];
  let t = opening.replace(/[\u00a0\u2009\u202f]/g, " ").replace(/[—−]/g, "–").replace(/\(\d{3,4}-\d\d(-\d\d)?\)/g, " "); // "(1542-10-15)15 October 1542" repeats itself for machines
  // "22 April [O.S. 10 April] 1870" puts the year after the old date; bring it forward, then drop the old dates, which the caller works out for itself.
  t = t.replace(new RegExp(`(\\d{1,2} ${MONTH}|${MONTH} \\d{1,2}),? (\\[[^\\]]*\\]),? (\\d{3,4})`, "gi"), (_, dm, _a, _b, br, y) => (/\d{4}/.test(dm) ? _ : `${dm} ${y} ${br}`));
  const blank = (s, at) => {
    if (/O\.?\s?S\.?|Old Style|Julian/i.test(s)) styles.push({ at, style: /\d/.test(s) ? "new" : "old" });      // "[O.S. 10 April]" follows a new-style date; "(O.S.)" labels an old one
    else if (/N\.?\s?S\.?|New Style|Gregorian/i.test(s)) styles.push({ at, style: /\d/.test(s) ? "old" : "new" });
    return " ".repeat(s.length);
  };
  t = t.replace(/\[[^\]]*\]/g, blank).replace(/\((?:[^()–]*\s)?(?:O\.?\s?S\.?|N\.?\s?S\.?|Old Style|New Style)(?:\s[^()–]*)?\)/g, blank)
    .replace(/\b(?:O\.\s?S\.|N\.\s?S\.|Old Style|New Style)/g, blank);
  const all = mentions(t);
  const civil = (f, bc) => ({
    y: f.era === "BC" || bc ? 1 - f.y : f.y, m: f.m, d: f.d, unsure: f.unsure, decade: f.decade,
    style: f.pair ? "new" : styles.find((s) => s.at >= f.end - 1 && s.at <= f.end + 3)?.style,
  });
  for (let i = 0; i + 1 < all.length; i++) {
    const a = all[i], b = all[i + 1], gap = t.slice(a.end, b.at);
    if (gap.length > 90 || !/–|\s-\s|^-|\bdied\b|\bd\.\s|\bdisappeared\b/.test(gap) || /[a-z]{3,}.*[a-z]{3,}.*[a-z]{3,}.*[a-z]{3,}.*[a-z]{3,}/i.test(gap)) continue;
    const bc = b.era === "BC" && !a.era && a.y >= b.y;
    const birth = civil(a, bc), death = civil(b);
    const age = death.y - birth.y;
    if (age < 10 || age > 122) continue; // a reign, or a range of possible birth years
    return { b: birth, d: death };
  }
  // "(born 5 June 1900, Mansfield, England, died Derby, England, 5 April 1976)" puts too much between the two for the
  // search above. "(died 27 January 672)" alone is how it says the birth isn't known.
  const soonAfter = (word) => { const w = t.slice(0, 400).match(word); return w && all.find((f) => f.at >= w.index && f.at - w.index < 30); };
  const born = soonAfter(/[(;,]\s*(?:born|b\.)\s/), death = soonAfter(/[(;,]\s*(?:died|d\.)\s/);
  return death ? { b: born ? civil(born) : { y: null, m: null, d: null, unsure: true }, d: civil(death) } : null;
}
