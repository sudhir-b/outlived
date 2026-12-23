// Works out when each person was born and died, from Wikidata's statements and the way Wikipedia's opening gives them.
import { civilFromDays, daysFromCivil, toJulian } from "../../src/lib/dates.ts";
import { readCache } from "./wikidata.mjs";
import { readSpan } from "./openings.mjs";
import { DATES } from "./by-hand.mjs";

const facts = readCache("wd-facts.json", {}), statements = readCache("wd-dates.json", {}), intros = readCache("wiki-intros.json", {});
export const british = new Set(Object.entries(readCache("add-countries.json", {})).filter(([k]) => k.startsWith("british")).flatMap(([, rows]) => rows.map(([id]) => id)));

const same = (a, b) => !!a && !!b && a.y === b.y && a.m === b.m && a.d === b.d;
const parse = (t) => { const [, y, m, d] = t.match(/^(-?\d+)-(\d\d)-(\d\d)/); return { y: Number(y), m: Number(m), d: Number(d) }; };
const before = (a, b) => daysFromCivil(a) < daysFromCivil(b);
/** Today's calendar for a date written in the old one. */
function fromJulian(j) {
  const n = daysFromCivil(j);
  for (let shift = -40; shift <= 14; shift++) if (same(toJulian(civilFromDays(n + shift)), j)) return civilFromDays(n + shift);
  throw new Error(`No such day: ${JSON.stringify(j)}`);
}
const CHANGEOVER = { y: 1582, m: 10, d: 15 }, BRITISH_CHANGEOVER = { y: 1752, m: 9, d: 14 };

/**
 * One exact date, from Wikidata's statements and the way Wikipedia's opening gives it. `date` is in today's calendar,
 * and `old` says the books give it in the old one. A date before the changeover is always in the old calendar: some
 * of Wikidata's are filed as if they weren't, which put Mary, Queen of Scots ten days out.
 */
function settle(id, side, seen, had, hadOld) {
  const stated = (statements[id]?.[side] ?? []).filter((s) => s.rank !== "Deprecated" && s.prec === 11)
    .sort((a, b) => (b.rank === "Preferred") - (a.rank === "Preferred"))
    .map((s) => ({ date: parse(s.t), old: s.cal === "J" }));
  if (had) stated.sort((a, b) => same(b.date, had) - same(a.date, had));
  const written = (s) => (s.old ? toJulian(s.date) : s.date);
  const done = (w, old, more) => ({ date: old ? fromJulian(w) : w, old, written: w, style: seen?.style, ...more });

  if (seen?.d) {
    const w = { y: seen.y, m: seen.m, d: seen.d };
    const inOld = stated.some((s) => s.old && same(written(s), w)), inNew = stated.some((s) => same(s.date, w));
    // The same day with the calendar left off, one way round or the other.
    const newAsOld = stated.some((s) => !s.old && same(toJulian(s.date), w)), oldAsNew = stated.some((s) => !s.old && same(s.date, toJulian(w)));
    // "9 or 10 October": either will do, so someone who has shipped keeps theirs.
    const kept = seen.unsure && had && stated.some((s) => same(s.date, had));
    if (!kept && (inOld || inNew || newAsOld || oldAsNew)) {
      const old = before(w, CHANGEOVER) || seen.style === "old" || (seen.style !== "new" && (inOld || (!inNew && newAsOld)));
      return done(w, old, { agreed: true });
    }
  }
  // Nothing agrees with Wikipedia, or there's nothing to go by. Someone who has shipped keeps the date they have.
  const s = had ? stated.find((s) => same(s.date, had)) ?? { date: had, old: !!hadOld, gone: true } : stated[0];
  if (!s) return null;
  const more = { agreed: false, clash: !!seen?.d && !seen.unsure, gone: s.gone };
  const w = written(s);
  return before(w, CHANGEOVER) ? done(w, true, more) : done(s.date, false, more);
}

/**
 * Britain kept the old calendar until 1752, so someone who died there before that has both dates in it. When only one
 * is marked, the other was missed. (On its own, an unmarked date can't be told apart: George III's is in the new one.)
 */
function bothOld(id, b, d) {
  if (!british.has(id) || b.old === d.old || !before(d.written, BRITISH_CHANGEOVER)) return [b, d];
  const fix = (x) => (x.old || x.style === "new" ? x : { ...x, old: true, date: fromJulian(x.written) });
  return [fix(b), fix(d)];
}

/** The best date Wikidata has, however rough, in the calendar of the time. */
function rough(id, side) {
  const best = (statements[id]?.[side] ?? []).filter((s) => s.rank !== "Deprecated" && s.prec >= 9)
    .sort((a, b) => (b.rank === "Preferred") - (a.rank === "Preferred") || b.prec - a.prec)[0];
  if (!best) return null;
  const c = best.prec === 11 && best.cal === "J" ? toJulian(parse(best.t)) : parse(best.t);
  return { ...c, precision: best.prec === 9 ? "year" : best.prec === 10 ? "month" : "day" };
}

/** The date that shipped, in the calendar of the time. Only an exact one can have been moved into today's; the 1st of a month is a rounded one. */
function asBooks(id, side, c) {
  if (c.d === 1) return c;
  const s = (statements[id]?.[side] ?? []).find((s) => s.prec === 11 && s.cal === "J" && same(parse(s.t), c));
  return s ? toJulian(c) : c;
}

/** A date checked by hand: as the books give it, so an old one has to be moved into today's calendar. */
function byHand([birth, death, old = ""]) {
  const read = (t, side) => {
    const [y, m, d] = t.match(/^(-?\d+)(?:-(\d\d))?(?:-(\d\d))?$/).slice(1).map((n) => n && Number(n));
    const c = { y, m: m ?? 1, d: d ?? 1 };
    return { precision: d ? "day" : m ? "month" : "year", c: old.includes(side) ? fromJulian(c) : c };
  };
  const b = read(birth, "b"), d = read(death, "d");
  const precision = ["year", "month", "day"].find((p) => p === b.precision || p === d.precision);
  return { birth: b.c, death: d.c, precision, julian: precision === "day" ? old || undefined : undefined };
}

/**
 * When someone was born and died, or null if it isn't known. `had` is their entry in the list that has shipped, if
 * they're in it: they're on people's phones, so their dates only change for a better one.
 */
export function lifespan(id, had) {
  if (DATES[id]) return { ...byHand(DATES[id]), hand: true };
  const opening = intros[facts[id]?.title], span = opening ? readSpan(opening) : null;
  const exact = had?.precision === "day" ? had : null;
  // Wikipedia giving the day for one end of a life and only the year for the other means the day in Wikidata is a guess.
  const guess = span && !!span.b.d !== !!span.d.d;
  if (!guess && (!had || exact || (span?.b.d && span?.d.d))) {
    let b = settle(id, "b", span?.b, exact?.birth, had?.julian?.includes("b")), d = settle(id, "d", span?.d, exact?.death, had?.julian?.includes("d"));
    if (b && d) [b, d] = bothOld(id, b, d);
    if (b && d && (!had || exact || (b.agreed && d.agreed))) {
      return { birth: b.date, death: d.date, precision: "day", julian: (b.old ? "b" : "") + (d.old ? "d" : "") || undefined, span, sides: { b, d } };
    }
  }
  const end = (side, given) => {
    const c = given ? asBooks(id, side, given) : rough(id, side), w = span?.[side];
    if (!c || !guess || w.decade || !w.y || w.y === c.y) return c;
    return (statements[id]?.[side] ?? []).some((s) => s.rank !== "Deprecated" && parse(s.t).y === w.y) ? { ...c, y: w.y, m: w.m ?? 1, d: w.d ?? 1 } : c;
  };
  const b = end("b", had?.birth), d = end("d", had?.death);
  if (!b || !d) return null;
  const known = (c, w, precision) => (precision === "year" || (guess && !w.m) ? "year" : precision === "day" && guess && !w.d ? "month" : precision);
  const both = [known(b, span?.b, had?.precision ?? b.precision), known(d, span?.d, had?.precision ?? d.precision)];
  const precision = both.includes("year") ? "year" : "month";
  const round = (c) => ({ y: c.y, m: precision === "year" ? 1 : c.m, d: 1 });
  return { birth: round(b), death: round(d), precision, span, guess };
}
