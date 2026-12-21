import { useState } from "react";
import type { Funding } from "../useFunding";
import { fmtDate } from "../lib/dates";
import { Markdown } from "../lib/markdown";

/** The "latest updates" tab: every change the scout logged, newest day first. */
export function UpdatesFeed({ f, onOpen }: { f: Funding; onOpen: (key: string) => void }) {
  const { updates, today } = f.data;
  if (!updates.length) return <div className="list"><div className="empty">لسا ما في تحديثات مسجّلة.</div></div>;
  const byDay = new Map<string, typeof updates>();
  updates.forEach((u) => byDay.set(u.date, [...(byDay.get(u.date) ?? []), u]));
  const days = [...byDay.keys()].sort().reverse();
  return (
    <div className="feed">
      {days.map((d) => (
        <div key={d}>
          <h3>{d === today ? "اليوم، " : ""}{fmtDate(d)}</h3>
          {byDay.get(d)!.map((u, i) => (
            <button key={u.key + i} className="item" onClick={() => onOpen(u.key)}>
              <b dir="auto">{u.name}</b>
              <span dir="auto">{u.text}</span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Programmes the scout ruled out or that have expired, with the reason. */
export function ClosedTable({ f, onOpen }: { f: Funding; onOpen: (key: string) => void }) {
  const { closed } = f.data;
  return (
    <div className="list scroll">
      <table className="stack">
        <thead><tr><th>البرنامج</th><th>السبب</th><th>آخر فحص</th></tr></thead>
        <tbody>
          {closed.length ? closed.map((c) => (
            <tr key={c.key}>
              <td dir="auto" data-l="البرنامج"><button onClick={() => onOpen(c.key)}>{c.name || c.key}</button></td>
              <td dir="auto" data-l="السبب">{c.reason}</td>
              <td data-l="آخر فحص">{fmtDate(c.last_checked)}</td>
            </tr>
          )) : <tr><td colSpan={3} className="empty">لسا فاضي.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

/** The daily reports, one per day. */
export function Reports({ f }: { f: Funding }) {
  const { reports } = f.data;
  const [pick, setPick] = useState<string | null>(null);
  if (!reports.length) return <div className="reports"><div className="rl" /><div className="md"><p className="empty">لسا ما في تقارير.</p></div></div>;
  const current = reports.find((r) => r.date === pick) ?? reports[0];
  return (
    <div className="reports">
      <div className="rl">
        {reports.map((r) => (
          <button key={r.date} aria-pressed={r.date === current.date} onClick={() => setPick(r.date)}>{fmtDate(r.date)}</button>
        ))}
      </div>
      <div className="md"><Markdown text={current.markdown} /></div>
    </div>
  );
}
