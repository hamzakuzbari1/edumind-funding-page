import { useState, type ReactNode } from "react";
import { MONTHS, WEEK, dayLabel, daysLeft, localToday, pad } from "../lib/dates";
import { downloadIcs } from "../lib/ics";
import { oppCount } from "../lib/text";
import { dateOf, type DateMode } from "../selectors";
import type { Item } from "../types";
import { useToast } from "./Toast";

type Row = (o: Item) => ReactNode;

/** How many days are unfolded when the list opens; older ones fold so a year of finds stays short. */
const OPEN_DAYS = 3;

interface DaysProps {
  rows: Item[];
  row: Row;
  /** Date of the scout's last run, listed even with no finds; "" to leave it out. */
  lastRun: string;
  /** While searching, every day with a match is unfolded. */
  filtering: boolean;
  empty: ReactNode;
}

/** One group per day the scout found something, newest first. */
export function DaysList({ rows, row, lastRun, filtering, empty }: DaysProps) {
  const [folds, setFolds] = useState<Record<string, boolean>>({});
  const groups = new Map<string, Item[]>();
  if (lastRun) groups.set(lastRun, []);
  rows.forEach((o) => { const d = o.first_seen ?? ""; groups.set(d, [...(groups.get(d) ?? []), o]); });
  const days = [...groups.keys()].sort().reverse();
  if (!days.length) return <>{empty}</>;

  return (
    <div className="days-list">
      {days.map((d, i) => {
        const list = groups.get(d)!;
        const open = list.length > 0 && (folds[d] ?? (filtering || i < OPEN_DAYS));
        return (
          <section key={d}>
            <button type="button" className="dayhead" aria-expanded={open} disabled={!list.length} onClick={() => setFolds((c) => ({ ...c, [d]: !open }))}>
              <b>{d ? dayLabel(d) : "بلا تاريخ"}</b>
              <span>{list.length ? oppCount(list.length) : "ما انلقى شي جديد"}</span>
              {list.length > 0 && <svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>}
            </button>
            {open && <div className="list">{list.map(row)}</div>}
          </section>
        );
      })}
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
