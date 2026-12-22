export const pad = (n: number) => String(n).padStart(2, "0");

export const MONTHS = ["كانون التاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين التاني", "كانون الأول"];
export const WEEK = ["سبت", "أحد", "اتنين", "تلاتا", "أربعا", "خميس", "جمعة"];

export const DAY_NAMES = ["السبت", "الأحد", "الاتنين", "التلاتا", "الأربعا", "الخميس", "الجمعة"];

/** "اليوم، 22 كانون الأول" (or the weekday's name), with the year only when it isn't this one. */
export function dayLabel(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const diff = daysLeft(iso);
  const name = diff === 0 ? "اليوم" : diff === -1 ? "مبارح" : diff === 1 ? "بكرا" : DAY_NAMES[(new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 1) % 7];
  return `${name}، ${d} ${MONTHS[m - 1]}${y === Number(localToday().slice(0, 4)) ? "" : " " + y}`;
}

/** Today as YYYY-MM-DD in the browser's own time zone. */
export function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Whole days from today until an ISO date (negative if it has passed), or null with no date. */
export function daysLeft(iso?: string | null): number | null {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const [ty, tm, td] = localToday().split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86400000);
}

export function fmtDate(iso?: string | null): string {
  if (!iso) return "";
  const [y, m, d] = String(iso).slice(0, 10).split("-");
  return `${+d}/${+m}/${y}`;
}

const EN_MONTH: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

/** The ISO date a number of days after (or before) another. */
export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** The Saturday that opens the week of a date. */
export function weekStart(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return addDays(iso, -((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 1) % 7));
}

/** "19 إلى 25 كانون الأول", with the year only when it isn't this one. */
export function weekLabel(start: string): string {
  const end = addDays(start, 6);
  const [, m1, d1] = start.split("-").map(Number);
  const [y2, m2, d2] = end.split("-").map(Number);
  const year = y2 === Number(localToday().slice(0, 4)) ? "" : " " + y2;
  return `${d1}${m1 === m2 ? "" : " " + MONTHS[m1 - 1]} إلى ${d2} ${MONTHS[m2 - 1]}${year}`;
}

/** The word after a number of days: "9 أيام", "40 يوم". */
export const daysWord = (n: number): string => (n >= 3 && n <= 10 ? "أيام" : "يوم");

/** Turns "Opens around Mar 2027" into 2027-03-01, or null when no month and year can be found. */
export function expectedDate(text?: string): string | null {
  const m = String(text || "").match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(20\d\d)\b/i);
  return m ? `${m[2]}-${pad(EN_MONTH[m[1].toLowerCase()])}-01` : null;
}

/** A deadline this close needs attention now. */
export const PRIORITY_DAYS = 30;

/** "soon" within 14 days, "mid" within 30, otherwise "far". Empty when there is no upcoming date. */
export function urgency(d: number | null): "soon" | "mid" | "far" | "" {
  if (d === null || d < 0) return "";
  return d <= 14 ? "soon" : d <= PRIORITY_DAYS ? "mid" : "far";
}
