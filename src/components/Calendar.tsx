import { useMemo, useState } from "react";
import type { Funding } from "../useFunding";
import { MONTHS, WEEK, daysLeft, expectedDate, fmtDate, localToday, pad } from "../lib/dates";
import { downloadIcs } from "../lib/ics";
import { stateOf } from "../selectors";
import { useToast } from "./Toast";

type EventKind = "deadline" | "new" | "update" | "open";
interface CalEvent { date: string; kind: EventKind; key: string; name: string; text?: string }

const KIND_LABEL: Record<EventKind, string> = { deadline: "آخر موعد", new: "انلقت", update: "تحديث", open: "بيفتح تقريباً" };
const ORDER: Record<EventKind, number> = { deadline: 0, open: 1, new: 2, update: 3 };
const LEGEND: Array<[EventKind, string]> = [
  ["deadline", "آخر موعد للتقديم"], ["new", "انلقت جديدة"], ["update", "تحديث"], ["open", "بيفتح التقديم (تقريباً)"],
];

function allEvents(f: Funding): CalEvent[] {
  const ev: CalEvent[] = [];
  for (const o of f.items) {
    const name = o.name || o.key;
    if (o.deadline) ev.push({ date: o.deadline, kind: "deadline", key: o.key, name, text: o.deadline_text });
    if (o.first_seen) ev.push({ date: o.first_seen, kind: "new", key: o.key, name, text: o._k === "watch" ? "انضافت للمستقبل" : o._k === "closed" ? "انضافت للمستبعدة" : "انضافت للفرص" });
    for (const c of o.changes ?? []) if (!/انضافت أول مرة/.test(c.text)) ev.push({ date: c.date, kind: "update", key: o.key, name, text: c.text });
    if (o._k === "watch") { const d = expectedDate(o.expected); if (d) ev.push({ date: d, kind: "open", key: o.key, name, text: o.expected }); }
  }
  return ev;
}

export function Calendar({ f, onOpen }: { f: Funding; onOpen: (key: string) => void }) {
  const toast = useToast();
  const t = localToday().split("-").map(Number);
  const [ym, setYm] = useState({ y: t[0], m: t[1] });
  const [sel, setSel] = useState<string | null>(null);
  const [on, setOn] = useState<Record<EventKind, boolean>>({ deadline: true, new: true, update: true, open: true });

  const byDay = useMemo(() => {
    const map: Record<string, CalEvent[]> = {};
    allEvents(f).filter((e) => on[e.kind]).forEach((e) => (map[e.date] ??= []).push(e));
    Object.values(map).forEach((l) => l.sort((a, b) => ORDER[a.kind] - ORDER[b.kind]));
    return map;
  }, [f, on]);

  const move = (d: number) => {
    let { y, m } = ym;
    m += d;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    setYm({ y, m }); setSel(null);
  };

  const today = localToday();
  const startOffset = (new Date(Date.UTC(ym.y, ym.m - 1, 1)).getUTCDay() + 1) % 7;
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const dt = new Date(Date.UTC(ym.y, ym.m - 1, 1 + i - startOffset));
    if (i >= 35 && dt.getUTCMonth() !== ym.m - 1) break;
    const iso = `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
    const list = byDay[iso] ?? [];
    const out = dt.getUTCMonth() !== ym.m - 1;
    cells.push(
      <button key={iso} className={"d" + (out ? " out" : "") + (iso === today ? " today" : "")} aria-pressed={iso === sel}
        aria-label={`${dt.getUTCDate()} ${MONTHS[dt.getUTCMonth()]}، ${list.length} حدث`} onClick={() => setSel(sel === iso ? null : iso)}>
        <span className="n">{dt.getUTCDate()}</span>
        {list.slice(0, 3).map((e, i2) => <span key={e.key + i2} className={"ev " + e.kind} dir="auto">{e.name}</span>)}
        {list.length > 3 && <span className="more">و{list.length - 3} كمان</span>}
        <span className="dots">{list.slice(0, 8).map((e, i2) => <span key={e.key + i2} className={"dot " + e.kind} />)}</span>
      </button>,
    );
  }

  const exportAll = () => {
    const list = f.data.open.filter((o): o is typeof o & { deadline: string } => !!o.deadline && (daysLeft(o.deadline) ?? -1) >= 0 && stateOf(f, o.key) !== "ignored");
    if (!list.length) { toast("ما في مواعيد جاية لتنزّلها."); return; }
    downloadIcs(list, "edumind-funding-deadlines.ics");
    toast(`نزّلت ${list.length} موعد. افتح الملف حتى ينضافوا لتقويمك.`);
  };

  const monthPrefix = `${ym.y}-${pad(ym.m)}`;
  const monthCount = Object.entries(byDay).filter(([d]) => d.startsWith(monthPrefix)).reduce((s, [, l]) => s + l.length, 0);
  const next = f.items.filter((o) => o.deadline && (daysLeft(o.deadline) ?? -1) >= 0).sort((a, b) => a.deadline!.localeCompare(b.deadline!))[0];

  return (
    <section>
      <div className="calbar">
        <button className="btn" aria-label="الشهر يلي قبل" onClick={() => move(-1)}>‹ قبل</button>
        <h2>{MONTHS[ym.m - 1]} {ym.y}</h2>
        <button className="btn" aria-label="الشهر يلي بعد" onClick={() => move(1)}>بعد ›</button>
        <button className="btn" onClick={() => { setYm({ y: t[0], m: t[1] }); setSel(null); }}>هالشهر</button>
        <button className="btn" onClick={exportAll}>حمّل كل المواعيد لتقويمك</button>
      </div>
      <div className="legend">
        {LEGEND.map(([k, label]) => (
          <label key={k}>
            <input type="checkbox" checked={on[k]} onChange={(e) => setOn((cur) => ({ ...cur, [k]: e.target.checked }))} />
            <span className={"dot " + k} /> {label}
          </label>
        ))}
      </div>
      <div className="cal">
        {WEEK.map((w) => <div key={w} className="wd">{w}</div>)}
        {cells}
      </div>
      <div className="calday">
        {sel ? (
          <>
            <h3>{fmtDate(sel)}</h3>
            {(byDay[sel] ?? []).length
              ? byDay[sel].map((e, i) => (
                <button key={e.key + i} className="dayitem" onClick={() => onOpen(e.key)}>
                  <span className={"dot " + e.kind} />
                  <span style={{ flex: 1, minWidth: 0 }}><b dir="auto">{e.name}</b><br /><span dir="auto">{KIND_LABEL[e.kind]}: {e.text || ""}</span></span>
                </button>
              ))
              : <p className="hint">ما في شي بهاليوم.</p>}
          </>
        ) : (
          <p className="hint">
            اكبس على أي يوم حتى تشوف فرصه وتحديثاته. بهالشهر في {monthCount} حدث.
            {next && <> أقرب آخر موعد هو <b dir="auto">{next.name}</b> بـ {fmtDate(next.deadline)}.</>}
          </p>
        )}
      </div>
    </section>
  );
}
