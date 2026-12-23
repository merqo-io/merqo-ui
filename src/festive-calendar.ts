// Pure and directive-free so Server Components can import it. Runs are
// Singapore calendar days, inclusive of both ends.

import { sgDayKey, type DateInput } from "./time";

export type Festival =
  | "chinese-new-year"
  | "hari-raya-puasa"
  | "national-day"
  | "deepavali"
  | "christmas";

interface Run {
  festival: Festival;
  first: string;
  last: string;
}

// "MM-DD" keys: these fall on the same dates every year.
const ANNUAL_RUNS: readonly Run[] = [
  { festival: "national-day", first: "08-01", last: "08-10" },
  { festival: "christmas", first: "12-01", last: "12-26" },
];

// Lunar-calendar festivals move each year, so each run is dated around the
// holiday the Ministry of Manpower (MOM) gazettes. A year with no entry shows
// no decoration for them; add a year only once MOM has gazetted it.
// 2027 holidays (Chinese New Year 6-7 Feb, Hari Raya Puasa 10 Mar, Deepavali
// 28 Oct): https://mom.gov.sg/newsroom/press-releases/2026/0618-public-holidays-for-2027
const LUNAR_RUNS: readonly Run[] = [
  { festival: "chinese-new-year", first: "2027-01-23", last: "2027-02-20" },
  { festival: "hari-raya-puasa", first: "2027-03-03", last: "2027-03-17" },
  { festival: "deepavali", first: "2027-10-14", last: "2027-10-29" },
];

const covers = (run: Run, key: string) => key >= run.first && key <= run.last;

/** The festival whose decoration run is on in Singapore, or null. */
export function festivalOn(input: DateInput): Festival | null {
  const day = sgDayKey(input);
  const monthDay = day.slice(5);
  const run =
    LUNAR_RUNS.find((lunar) => covers(lunar, day)) ??
    ANNUAL_RUNS.find((annual) => covers(annual, monthDay));
  return run?.festival ?? null;
}
