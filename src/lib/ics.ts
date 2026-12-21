import type { Opportunity } from "../types";
import { pad } from "./dates";
import { safeUrl } from "./text";

const ymd = (iso: string) => iso.replace(/-/g, "");
function nextDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + 1));
  return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}`;
}
const icsEscape = (s: string) => s.replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
const describe = (o: Opportunity) => [o.deadline_text, o.amount, safeUrl(o.link)].filter(Boolean).join("\n");

export function gcalUrl(o: Opportunity & { deadline: string }): string {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: "آخر موعد: " + (o.name || o.key),
    dates: `${ymd(o.deadline)}/${nextDay(o.deadline)}`,
    details: describe(o),
  });
  return "https://calendar.google.com/calendar/render?" + p.toString();
}

/** Downloads an .ics file with one all-day event per deadline and a reminder a week before. */
export function downloadIcs(list: Array<Opportunity & { deadline: string }>, file: string): void {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//EduMind//Funding//AR", "CALSCALE:GREGORIAN", "X-WR-CALNAME:فرص تمويل EduMind"];
  for (const o of list) {
    const title = o.name || o.key;
    lines.push(
      "BEGIN:VEVENT", `UID:${o.key}-${ymd(o.deadline)}@edumind-funding`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(o.deadline)}`, `DTEND;VALUE=DATE:${nextDay(o.deadline)}`,
      `SUMMARY:${icsEscape("آخر موعد: " + title)}`, `DESCRIPTION:${icsEscape(describe(o))}`,
    );
    const url = safeUrl(o.link);
    if (url) lines.push(`URL:${url}`);
    lines.push("BEGIN:VALARM", "TRIGGER:-P7D", "ACTION:DISPLAY", `DESCRIPTION:${icsEscape("باقي أسبوع: " + title)}`, "END:VALARM", "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" }));
  a.download = file;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
