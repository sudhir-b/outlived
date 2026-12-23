import raw from "../data/people.json";
import { Civil, Precision, addMonths, effective, lifespanDays, outliveDate, daysBetween, toJulian, today, yearsMonths } from "./dates";

export type Person = {
  id: string;
  name: string;
  desc: string;
  birth: Civil; // today's calendar throughout, so lifespans can be counted in days
  death: Civil;
  precision: Precision;
  themes: string[];
  rank: number;
  sex?: "m" | "f";
  aka?: string;                // other names, already folded for search: "jfk|jack kennedy"
  julian?: "b" | "d" | "bd";   // which dates the history books give in the old calendar
  quiet?: true;                // left out of lists and Surprise me; searching still finds them
};

// Everyone the app knows. The best known come from people.json. more.json adds people who are only there to be
// searched for (mostly British, and the Hearts players); it's twice the size, so it isn't read until it's needed.
const FAMOUS = raw as Person[];
const byId = new Map(FAMOUS.map((p) => [p.id, p]));
let more: Person[] | null = null;
function loadMore(): Person[] {
  if (!more) {
    more = require("../data/more.json") as Person[];
    for (const p of more) byId.set(p.id, p);
  }
  return more;
}
export function personById(id: string): Person | undefined {
  if (!byId.has(id)) loadMore();
  return byId.get(id);
}

/** Who the lists, "Add everyone" and Surprise me offer, best known first. */
export const PEOPLE: Person[] = FAMOUS.filter((p) => !p.quiet);
/** Who a search looks through. */
export const everyone = (): Person[] => (all ??= [...FAMOUS, ...loadMore()]);
let all: Person[] | null = null;

export const THEMES: { key: string; label: string; emoji: string }[] = [
  { key: "sixties", label: "Died in their 60s", emoji: "⏳" },
  { key: "music", label: "Musicians", emoji: "🎵" },
  { key: "science", label: "Scientists", emoji: "🔬" },
  { key: "power", label: "Rulers & politicians", emoji: "👑" },
  { key: "words", label: "Writers & thinkers", emoji: "✒️" },
  { key: "art", label: "Artists", emoji: "🎨" },
  { key: "screen", label: "Screen & stage", emoji: "🎬" },
  { key: "sport", label: "Sportspeople", emoji: "🏆" },
  { key: "explore", label: "Explorers & soldiers", emoji: "🧭" },
  { key: "faith", label: "Religious figures", emoji: "🕊️" },
  { key: "ancient", label: "Ancient world", emoji: "🏛️" },
];

export type Outlive = {
  person: Person;
  lifespan: number;      // days they lived
  date: Civil;           // the day the user reaches that lifespan
  daysAway: number;      // negative = already passed
};

// Dates known only to the year or month give an age, not a count of days: "about 60" means your 60th birthday.
// Adding 60 years' worth of days instead landed a day either side of it, depending on where the leap years fell.
function outlastDate(p: Person, dob: Civil, lifespan: number): Civil {
  if (p.precision === "day") return outliveDate(dob, lifespan);
  const b = effective(p.birth, p.precision), d = effective(p.death, p.precision);
  return addMonths(dob, (d.y - b.y) * 12 + (d.m - b.m));
}

export function computeOutlive(person: Person, dob: Civil, ref: Civil = today()): Outlive {
  const lifespan = lifespanDays(person.birth, person.death, person.precision);
  const date = outlastDate(person, dob, lifespan);
  return { person, lifespan, date, daysAway: daysBetween(ref, date) };
}

/** Birth and death as the history books and Wikipedia give them: in the old calendar for people who lived by it. */
export function bookDates(p: Person): { birth: Civil; death: Civil } {
  return {
    birth: p.julian?.includes("b") ? toJulian(p.birth) : p.birth,
    death: p.julian?.includes("d") ? toJulian(p.death) : p.death,
  };
}

/** How long someone lived, counted by the calendar as a biography would. Dividing days by 365.2425 is out by a year for some who died on their birthday. */
function lived(p: Person): { years: number; months: number } {
  const { birth, death } = bookDates(p);
  if (p.precision === "year") return { years: death.y - birth.y, months: 0 };
  return yearsMonths(effective(birth, p.precision), effective(death, p.precision));
}
/** Age at death for a sentence: "67", or "about 60" when the dates are only known to the year. */
export const ageInWords = (p: Person) => (p.precision === "year" ? `about ${lived(p).years}` : String(lived(p).years));
/** Age at death for a scoreboard: "67y 5m". Year-only dates can't support months, so those read "~60y". */
export function formatLived(p: Person): string {
  const { years, months } = lived(p);
  if (p.precision === "year") return `~${years}y`;
  return months > 0 ? `${years}y ${months}m` : `${years}y`;
}
/** Too young to talk about beating. */
export const diedYoung = (p: Person) => lived(p).years < 50;

/** The English Wikipedia article. Wikidata redirects from the person's id, so the app doesn't need to ship titles. */
export const wikipediaUrl = (p: Person) => `https://www.wikidata.org/wiki/Special:GoToLinkedPage/enwiki/${p.id}`;

/** People who lived at least as long as you have so far: the only ones left to outlast. */
export function stillAhead(dob: Civil, ref: Civil = today()): Person[] {
  return PEOPLE.filter((p) => computeOutlive(p, dob, ref).daysAway >= 0);
}

/** How many of the best known someone born on `dob` has already lived longer than. */
export function countOutlasted(dob: Civil, ref: Civil = today()): number {
  return PEOPLE.length - stillAhead(dob, ref).length;
}

// Surprise me draws from the well-known end of the list, so the picks are people you'll have heard of. A few are the
// soonest due among the very best known: ten names drawn at random leave most people without a reminder for a year.
const SURPRISE_POOL = 1500;
const WELL_KNOWN = 500;
const DUE_SOON = 3;
export function surprise(n: number, dob: Civil, exclude: Set<string>, ref: Civil = today()): Person[] {
  const ahead = stillAhead(dob, ref);
  const free = (p: Person) => !exclude.has(p.id);
  const famous = new Set(PEOPLE.slice(0, WELL_KNOWN));
  const soon = ahead.filter((p) => famous.has(p) && free(p))
    .sort((a, b) => computeOutlive(a, dob, ref).daysAway - computeOutlive(b, dob, ref).daysAway)
    .slice(0, Math.min(DUE_SOON, n));
  const rest = ahead.slice(0, SURPRISE_POOL).filter((p) => free(p) && !soon.includes(p));
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [...soon, ...rest.slice(0, n - soon.length)];
}

/** The next days with a milestone, soonest first. People who share a day come together, and it counts once towards the limit. */
export function milestoneDays(outlives: Outlive[], limit: number, include: (o: Outlive) => boolean = (o) => o.daysAway >= 0): Outlive[][] {
  const days = new Map<number, Outlive[]>();
  for (const o of outlives.filter(include).sort((a, b) => a.daysAway - b.daysAway)) {
    const day = days.get(o.daysAway);
    if (day) day.push(o);
    else if (days.size < limit) days.set(o.daysAway, [o]);
    else break;
  }
  return [...days.values()];
}
