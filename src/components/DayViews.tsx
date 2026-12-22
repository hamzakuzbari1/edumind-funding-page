import { useState, type ReactNode } from "react";
import { MONTHS, WEEK, addDays, dayLabel, daysLeft, localToday, pad, weekLabel, weekStart } from "../lib/dates";
import { downloadIcs } from "../lib/ics";
import { oppCount } from "../lib/text";
import { dateOf, type DateMode } from "../selectors";
import type { Item } from "../types";
import { useToast } from "./Toast";

type Row = (o: Item) => ReactNode;

interface WeekProps {
  rows: Item[];
  row: Row;
  empty: ReactNode;
}

/** One week at a time: pick a day to see what the scout found on it, or show the whole week. */
export function WeekBoard({ rows, row, empty }: WeekProps) {
  const [picked, setPicked] = useState("");
  const [week, setWeek] = useState("");
  const [whole, setWhole] = useState(false);

  const today = localToday();
  const found = rows.map((o) => o.first_seen ?? "").filter(Boolean).sort();
  const latest = found[found.length - 1] ?? today;
  // Until a week or day is chosen, follow the latest find.
  const start = week || weekStart(latest);
  const days = WEEK.map((_, i) => addDays(start, i));
  const on = (d: string) => rows.filter((o) => o.first_seen === d);
  const withFinds = days.filter((d) => on(d).length);
  const day = days.includes(picked) ? picked : withFinds[withFinds.length - 1] ?? (days.includes(today) ? today : days[0]);

  const first = weekStart(found[0] ?? today);
  const last = weekStart(latest > today ? latest : today);
  const go = (step: number) => { setWeek(addDays(start, step * 7)); setPicked(""); };

  if (!rows.length) return <>{empty}</>;
  const list = on(day);

  return (
    <div>
      <div className="week">
        <div className="wkhead">
          <button type="button" className="wknav" aria-label="الأسبوع يلي قبل" disabled={start <= first} onClick={() => go(-1)}><Chevron dir="right" /></button>
          <b aria-live="polite">{weekLabel(start)}</b>
          <button type="button" className="wknav" aria-label="الأسبوع يلي بعد" disabled={start >= last} onClick={() => go(1)}><Chevron dir="left" /></button>
          <button type="button" className="wkall" aria-pressed={whole} onClick={() => setWhole(!whole)}>كل الأسبوع</button>
        </div>
        <div className="wkdays" role="group" aria-label="أيام الأسبوع">
          {days.map((d, i) => {
            const n = on(d).length;
            return (
              <button key={d} type="button" className={d === today ? "today" : ""} disabled={d > today && !n}
                aria-pressed={!whole && d === day} aria-label={`${dayLabel(d)}، ${n ? oppCount(n) : "ما في فرص"}`}
                onClick={() => { setPicked(d); setWeek(start); setWhole(false); }}>
                <span>{WEEK[i]}</span><b>{Number(d.slice(8))}</b><i>{n || ""}</i>
              </button>
            );
          })}
        </div>
      </div>
      {whole ? (
        withFinds.length ? [...withFinds].reverse().map((d) => (
          <section className="picked" key={d}>
            <h2>{dayLabel(d)}<span>{oppCount(on(d).length)}</span></h2>
            <div className="list">{on(d).map(row)}</div>
          </section>
        )) : <div className="list"><div className="empty">ما انلقى شي بهالأسبوع.</div></div>
      ) : (
        <section className="picked">
          <h2>{dayLabel(day)}<span>{list.length ? oppCount(list.length) : ""}</span></h2>
          <div className="list">{list.length ? list.map(row) : <div className="empty">ما انلقى شي جديد بهاليوم.</div>}</div>
        </section>
      )}
    </div>
  );
}

const MODE_LABEL: Record<DateMode, string> = { found: "يوم ما انلقت", deadline: "آخر موعد" };

/** In a right-to-left page the previous month sits on the right and points right. */
function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d={dir === "right" ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} />
    </svg>
  );
}

const monthOf = (iso: string) => { const [y, mo] = iso.split("-").map(Number); return { y, mo }; };

/** A month calendar beside the rows of the chosen day. Days that have opportunities are marked with their count. */
export function DateBoard({ rows, row }: { rows: Item[]; row: Row }) {
  const toast = useToast();
  const [mode, setMode] = useState<DateMode>("found");
  const [picked, setPicked] = useState("");
  const [month, setMonth] = useState<{ y: number; mo: number } | null>(null);

  const counts: Record<string, number> = {};
  rows.forEach((o) => { const d = dateOf(o, mode); if (d) counts[d] = (counts[d] ?? 0) + 1; });

  // With nothing picked yet: the latest day with finds, or the nearest deadline.
  const marked = Object.keys(counts).sort();
  const today = localToday();
  const latest = marked[marked.length - 1];
  const day = picked || (mode === "found" ? latest : marked.find((d) => d >= today) ?? latest) || today;
  const ym = month ?? monthOf(day);
  const list = rows.filter((o) => dateOf(o, mode) === day);

  const move = (step: number) => {
    const at = new Date(Date.UTC(ym.y, ym.mo - 1 + step, 1));
    setMonth({ y: at.getUTCFullYear(), mo: at.getUTCMonth() + 1 });
  };
  const changeMode = (m: DateMode) => { setMode(m); setPicked(""); setMonth(null); };

  const cells = [];
  const offset = (new Date(Date.UTC(ym.y, ym.mo - 1, 1)).getUTCDay() + 1) % 7;
  const len = new Date(Date.UTC(ym.y, ym.mo, 0)).getUTCDate();
  for (let i = 0; i < offset; i++) cells.push(<span key={"b" + i} />);
  for (let d = 1; d <= len; d++) {
    const iso = `${ym.y}-${pad(ym.mo)}-${pad(d)}`;
    const n = counts[iso] ?? 0;
    cells.push(
      <button key={iso} type="button" disabled={!n} className={(iso === today ? "today " : "") + (n ? "has" : "")}
        aria-pressed={iso === day} aria-label={`${d} ${MONTHS[ym.mo - 1]}${n ? `، ${oppCount(n)}` : ""}`}
        onClick={() => { setPicked(iso); setMonth(monthOf(iso)); }}>
        {d}{n ? <i>{n}</i> : null}
      </button>,
    );
  }
  const monthTotal = Object.entries(counts).filter(([d]) => d.startsWith(`${ym.y}-${pad(ym.mo)}`)).reduce((s, [, n]) => s + n, 0);

  const exportAll = () => {
    const due = rows.filter((o): o is Item & { deadline: string } => !!o.deadline && (daysLeft(o.deadline) ?? -1) >= 0);
    if (!due.length) { toast("ما في مواعيد جاية لتنزّلها."); return; }
    downloadIcs(due, "edumind-funding-deadlines.ics");
    toast(`نزّلت ${due.length} موعد. افتح الملف حتى ينضافوا لتقويمك.`);
  };

  return (
    <div className="dateboard">
      <div className="cal">
        <div className="seg small" role="group" aria-label="شو التاريخ">
          {(["found", "deadline"] as DateMode[]).map((k) => (
            <button key={k} type="button" aria-pressed={mode === k} onClick={() => changeMode(k)}>{MODE_LABEL[k]}</button>
          ))}
        </div>
        <div className="dp-head">
          <button type="button" aria-label="الشهر يلي قبل" onClick={() => move(-1)}><Chevron dir="right" /></button>
          <b>{MONTHS[ym.mo - 1]} {ym.y}</b>
          <button type="button" aria-label="الشهر يلي بعد" onClick={() => move(1)}><Chevron dir="left" /></button>
        </div>
        <div className="dp-grid">
          {WEEK.map((w) => <span key={w} className="wd">{w}</span>)}
          {cells}
        </div>
        <p className="hint dp-note">{monthTotal ? `بهالشهر ${oppCount(monthTotal)}. اكبس على يوم معلّم.` : "ما في فرص بهالشهر. جرّب شهر تاني."}</p>
        <div className="dp-foot">
          <button type="button" className="linkbtn" onClick={exportAll}>حمّل المواعيد لتقويمك</button>
        </div>
      </div>
      <div className="picked">
        <h2>{mode === "found" ? "انلقت" : "آخر موعدها"} {dayLabel(day)}<span>{list.length ? oppCount(list.length) : ""}</span></h2>
        {list.length ? <div className="list">{list.map(row)}</div> : <div className="list"><div className="empty">ما في فرص بهاليوم.</div></div>}
      </div>
    </div>
  );
}
