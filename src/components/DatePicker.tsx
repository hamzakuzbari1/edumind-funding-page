import { useEffect, useMemo, useRef, useState } from "react";
import { MONTHS, WEEK, daysLeft, fmtDate, localToday, pad } from "../lib/dates";
import { downloadIcs } from "../lib/ics";
import { dateOf, type DateMode } from "../selectors";
import type { Item } from "../types";
import { useToast } from "./Toast";

const MODE_LABEL: Record<DateMode, string> = { found: "يوم ما انلقت", deadline: "آخر موعد" };

export function CalendarIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  );
}

/** In a right-to-left page the previous month sits on the right and points right. */
function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d={dir === "right" ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} />
    </svg>
  );
}

interface Props {
  /** The rows of the current tab, before the date filter; their dates are what the picker marks. */
  rows: Item[];
  value: string;
  mode: DateMode;
  onPick: (date: string, mode: DateMode) => void;
}

/** A button that opens a small month view. Days with opportunities are marked; picking one filters the list to that day. */
export function DatePicker({ rows, value, mode, onPick }: Props) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [m, setM] = useState<DateMode>(mode);
  const [ym, setYm] = useState({ y: 0, mo: 0 });
  const box = useRef<HTMLDivElement>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    rows.forEach((o) => { const d = dateOf(o, m); if (d) c[d] = (c[d] ?? 0) + 1; });
    return c;
  }, [rows, m]);

  // Open on the chosen day's month, else the month with the latest find, else the nearest deadline.
  const startMonth = (mm: DateMode) => {
    const days = Object.keys(counts).sort();
    const today = localToday();
    const pick = (mm === mode && value) || (mm === "found" ? days[days.length - 1] : days.find((d) => d >= today) ?? days[days.length - 1]) || today;
    const [y, mo] = pick.split("-").map(Number);
    setYm({ y, mo });
  };

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); removeEventListener("keydown", esc); };
  }, [open]);

  useEffect(() => { if (open) startMonth(m); }, [open, m]); // eslint-disable-line react-hooks/exhaustive-deps

  const move = (d: number) => setYm(({ y, mo }) => { mo += d; if (mo < 1) { mo = 12; y--; } if (mo > 12) { mo = 1; y++; } return { y, mo }; });

  const today = localToday();
  const cells = [];
  if (ym.y) {
    const offset = (new Date(Date.UTC(ym.y, ym.mo - 1, 1)).getUTCDay() + 1) % 7;
    const len = new Date(Date.UTC(ym.y, ym.mo, 0)).getUTCDate();
    for (let i = 0; i < offset; i++) cells.push(<span key={"b" + i} />);
    for (let d = 1; d <= len; d++) {
      const iso = `${ym.y}-${pad(ym.mo)}-${pad(d)}`;
      const n = counts[iso] ?? 0;
      cells.push(
        <button key={iso} type="button" disabled={!n} className={(iso === today ? "today " : "") + (n ? "has" : "")}
          aria-pressed={iso === value && m === mode} aria-label={`${d} ${MONTHS[ym.mo - 1]}${n ? `، ${n} فرصة` : ""}`}
          onClick={() => { onPick(iso, m); setOpen(false); }}>
          {d}{n ? <i>{n}</i> : null}
        </button>,
      );
    }
  }
  const monthTotal = Object.entries(counts).filter(([d]) => d.startsWith(`${ym.y}-${pad(ym.mo)}`)).reduce((s, [, n]) => s + n, 0);

  const exportAll = () => {
    const list = rows.filter((o): o is Item & { deadline: string } => !!o.deadline && (daysLeft(o.deadline) ?? -1) >= 0);
    if (!list.length) { toast("ما في مواعيد جاية لتنزّلها."); return; }
    downloadIcs(list, "edumind-funding-deadlines.ics");
    toast(`نزّلت ${list.length} موعد. افتح الملف حتى ينضافوا لتقويمك.`);
  };

  return (
    <div className="dp" ref={box}>
      <button type="button" className={"fbtn" + (value ? " on" : "")} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(!open)}>
        <CalendarIcon />{value ? `${mode === "found" ? "انلقت" : "موعدها"} ${fmtDate(value)}` : "التاريخ"}
      </button>
      {open && (
        <div className="dp-pop" role="dialog" aria-label="اختار تاريخ">
          <div className="seg small" role="group" aria-label="شو التاريخ">
            {(["found", "deadline"] as DateMode[]).map((k) => (
              <button key={k} type="button" aria-pressed={m === k} onClick={() => setM(k)}>{MODE_LABEL[k]}</button>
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
          <p className="hint dp-note">{monthTotal ? `بهالشهر ${monthTotal} فرصة. اكبس على يوم معلّم.` : "ما في فرص بهالشهر. جرّب شهر تاني."}</p>
          <div className="dp-foot">
            {value && <button type="button" className="linkbtn" onClick={() => { onPick("", m); setOpen(false); }}>شيل التاريخ</button>}
            <button type="button" className="linkbtn" onClick={exportAll}>حمّل المواعيد لتقويمك</button>
          </div>
        </div>
      )}
    </div>
  );
}
