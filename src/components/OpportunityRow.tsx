import { useEffect, useRef, useState } from "react";
import type { Funding } from "../useFunding";
import { daysLeft, fmtDate } from "../lib/dates";
import { nameFromEmail, noEquity, plural, safeUrl } from "../lib/text";
import { stateOf } from "../selectors";
import { APPLIED_STATES, STATE_LABEL, typeLabel, type Item, type MarkState } from "../types";

export function DaysBox({ o }: { o: Item }) {
  if (o._k === "watch") return <div className="days small"><b>لاحقاً</b><span dir="auto">{o.expected}</span></div>;
  if (o._k === "closed") return <div className="days small"><b>مسكّرة</b></div>;
  const d = daysLeft(o.deadline);
  if (d === null) return <div className="days small"><b>بلا موعد</b>{/rolling/i.test(o.deadline_text || "") ? "مفتوح دايماً" : ""}</div>;
  if (d < 0) return <div className="days small"><b>خلص</b>{fmtDate(o.deadline)}</div>;
  return <div className={"days " + (d <= 14 ? "soon" : d <= 45 ? "mid" : "")}><b>{d}</b>{d === 0 ? "آخر يوم" : "يوم باقي"}</div>;
}

interface MarkButtonProps { f: Funding; k: string; state: MarkState; label: string; className?: string }

/** A button that toggles one mark ("applied", "interested", …) on an opportunity. */
export function MarkButton({ f, k, state, label, className }: MarkButtonProps) {
  const on = stateOf(f, k) === state;
  return (
    <button className={className} aria-pressed={on} onClick={() => f.setMark(k, on ? "" : state)}>
      {on ? "✓ " : ""}{label}
    </button>
  );
}

const MENU: Array<[MarkState, string]> = [["interested", "مهتمين"], ["applied", "قدّمنا"], ["later", "للمستقبل"], ["ignored", "تجاهلها"]];
/** Shown once we have applied: what happened next. */
export const STAGES: Array<[MarkState, string]> = [["interview", "وصلنا للمقابلة"], ["won", "ربحنا"], ["rejected", "ما قبلونا"]];

/** One compact button with a small menu, instead of four mark buttons on every row. */
function StatusMenu({ o, f }: { o: Item; f: Funding }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const s = stateOf(f, o.key);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    addEventListener("keydown", esc);
    box.current?.querySelector<HTMLElement>("[role=menuitemradio]")?.focus();
    return () => { document.removeEventListener("pointerdown", away); removeEventListener("keydown", esc); };
  }, [open]);
  const items = o._k === "open" ? MENU : MENU.filter(([k]) => k === "later" || k === "ignored");
  return (
    <div className="smenu" ref={box}>
      <button type="button" className={"sbtn" + (s ? " on " + s : "")} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {s ? STATE_LABEL[s] : "علّمها"}
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
      {open && (
        <div className="mlist" role="menu">
          {items.map(([k, label]) => (
            <button key={k} type="button" role="menuitemradio" aria-checked={s === k} onClick={() => { setOpen(false); void f.setMark(o.key, s === k ? "" : k); }}>
              {label}
            </button>
          ))}
          {APPLIED_STATES.includes(s as MarkState) && <>
            <span className="mhead">بعد التقديم</span>
            {STAGES.map(([k, label]) => (
              <button key={k} type="button" role="menuitemradio" aria-checked={s === k} onClick={() => { setOpen(false); void f.setMark(o.key, s === k ? "applied" : k); }}>{label}</button>
            ))}
          </>}
          {s && <button type="button" role="menuitem" className="clear" onClick={() => { setOpen(false); void f.setMark(o.key, ""); }}>شيل العلامة</button>}
        </div>
      )}
    </div>
  );
}

interface RowProps { o: Item; f: Funding; me: string; onOpen: (key: string) => void; showNew?: boolean }

export function OpportunityRow({ o, f, me, onOpen, showNew = true }: RowProps) {
  const s = stateOf(f, o.key), m = f.marks[o.key], url = safeUrl(o.link);
  const noteCount = f.notes.filter((n) => n.key === o.key).length;
  const list = f.tasks.filter((t) => t.key === o.key);
  const done = list.filter((t) => t.done).length;
  const owner = f.owners[o.key];
  const isNew = showNew && !!f.data.today && o.first_seen === f.data.today;
  const facts = [o.organiser, o.region, typeLabel(o.type), o._k === "open" && noEquity(o) ? "بلا حصة" : ""].filter(Boolean).join("، ");
  const tags = [
    s && s !== "ignored" && <span key="s" className="tag mine">{STATE_LABEL[s]}{m?.at ? " بـ " + fmtDate(m.at) : ""}</span>,
    owner && <span key="o" className="tag who">ماسكها {nameFromEmail(owner, me)}</span>,
    o._k === "watch" && <span key="w" className="tag warn">الدورة الجاية</span>,
    o.apply === "blocker" && <span key="a" className="tag bad" title={o.apply_reason}>في عائق</span>,
    o.verification === "check" && <span key="v" className="tag warn">بدها تأكيد</span>,
    list.length > 0 && <span key="t" className="prog"><i style={{ "--p": `${Math.round((done / list.length) * 100)}%` } as React.CSSProperties} />جهّزنا {done} من {list.length}</span>,
    noteCount > 0 && <span key="n" className="meta">{plural(noteCount, "ملاحظة وحدة", "ملاحظات")}</span>,
  ].filter(Boolean);

  // The whole row opens the details, except clicks on its own buttons and links.
  const open = (e: React.MouseEvent) => { if (!(e.target as HTMLElement).closest("button,a,select,input,.smenu")) onOpen(o.key); };

  return (
    <article className="row" onClick={open}>
      <DaysBox o={o} />
      <div className="body">
        <h3 className="name" dir="auto">
          <button onClick={() => onOpen(o.key)}>{o.name || o.key}</button>
          {isNew && <span className="newdot">جديدة</span>}
        </h3>
        {facts && <div className="org" dir="auto">{facts}</div>}
        {(o.amount || o.why) && <div className="amt" dir="auto">{o.amount || o.why}</div>}
        {tags.length > 0 && <div className="tags">{tags}</div>}
      </div>
      <div className="acts">
        <StatusMenu o={o} f={f} />
        {url && (
          <a className="ibtn" href={url} target="_blank" rel="noopener noreferrer" aria-label="الموقع الرسمي" title="الموقع الرسمي">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" /></svg>
          </a>
        )}
      </div>
    </article>
  );
}
