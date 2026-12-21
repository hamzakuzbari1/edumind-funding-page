import type { Funding } from "../useFunding";
import { daysLeft, fmtDate } from "../lib/dates";
import { nameFromEmail, noEquity, plural, safeUrl } from "../lib/text";
import { stateOf } from "../selectors";
import { STATE_LABEL, VERIFY_LABEL, type Item, type MarkState } from "../types";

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

interface RowProps { o: Item; f: Funding; me: string; onOpen: (key: string) => void }

export function OpportunityRow({ o, f, me, onOpen }: RowProps) {
  const s = stateOf(f, o.key), m = f.marks[o.key], url = safeUrl(o.link), ver = o.verification ? VERIFY_LABEL[o.verification] : undefined;
  const noteCount = f.notes.filter((n) => n.key === o.key).length;
  const list = f.tasks.filter((t) => t.key === o.key);
  const done = list.filter((t) => t.done).length;
  const last = o.changes?.[0];
  const showLast = last && !/انضافت أول مرة/.test(last.text);
  const hasMeta = showLast || noteCount > 0 || list.length > 0;
  const owner = f.owners[o.key];

  return (
    <article className="row">
      <DaysBox o={o} />
      <div>
        <h3 className="name" dir="auto"><button onClick={() => onOpen(o.key)}>{o.name || o.key}</button></h3>
        <div className="org" dir="auto">{o.organiser}</div>
        <div className="tags">
          {f.data.today && o.first_seen === f.data.today && <span className="tag new">جديدة اليوم</span>}
          {s && s !== "ignored" && <span className="tag mine">{STATE_LABEL[s]}{m?.at ? " بـ " + fmtDate(m.at) : ""}</span>}
          {owner && <span className="tag who">ماسكها {nameFromEmail(owner, me)}</span>}
          {o._k === "watch" && <span className="tag warn">الدورة الجاية</span>}
          {ver && <span className={"tag " + ver[1]}>{ver[0]}</span>}
          {o.type && <span className="tag" dir="auto">{o.type}</span>}
          {o.region && <span className="tag" dir="auto">{o.region}</span>}
          {o._k === "open" && noEquity(o) && <span className="tag">بلا حصة</span>}
        </div>
        {o.amount && <div className="amt" dir="auto">{o.amount}</div>}
        {o.why && <div className="amt" dir="auto">{o.why}</div>}
        {hasMeta && (
          <div className="meta">
            {[
              showLast && <span key="l">آخر تحديث بـ {fmtDate(last.date)}: <span dir="auto">{last.text.slice(0, 120)}</span></span>,
              noteCount > 0 && <span key="n">{plural(noteCount, "ملاحظة وحدة", "ملاحظات")}</span>,
              list.length > 0 && <span key="t" className="prog"><i style={{ "--p": `${Math.round((done / list.length) * 100)}%` } as React.CSSProperties} />جهّزنا {done} من {list.length}</span>,
            ].filter(Boolean).flatMap((x, i) => (i ? ["، ", x] : [x]))}
          </div>
        )}
      </div>
      <div className="marks" role="group" aria-label="حالتنا">
        {o._k === "open" && <MarkButton f={f} k={o.key} state="interested" label="مهتمين" />}
        {o._k === "open" && <MarkButton f={f} k={o.key} state="applied" label="قدّمنا" />}
        <MarkButton f={f} k={o.key} state="later" label="للمستقبل" />
        {s === "ignored"
          ? <button className="quiet" onClick={() => f.setMark(o.key, "")}>رجّعها</button>
          : <button className="quiet" onClick={() => f.setMark(o.key, "ignored")}>تجاهل</button>}
      </div>
      <div className="acts">
        <button className="btn main" onClick={() => onOpen(o.key)}>التفاصيل</button>
        {url && <a className="btn" href={url} target="_blank" rel="noopener noreferrer">الموقع الرسمي ↗</a>}
      </div>
    </article>
  );
}
