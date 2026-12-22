import type { Funding } from "../useFunding";
import { MONTHS, daysLeft, daysWord, expectedDate, fmtDate, localToday, urgency } from "../lib/dates";
import { nameFromEmail, plural } from "../lib/text";
import { stateOf, statusOf } from "../selectors";
import { APPLIED_STATES, STATE_LABEL, typeLabel, type Item, type MarkState } from "../types";
import { Flags } from "./Flag";
import { Caret, Menu } from "./Menu";

function When({ o }: { o: Item }) {
  if (o._k === "closed") return <div className="days none">مسكّرة</div>;
  if (o._k === "watch") {
    const at = expectedDate(o.expected);
    // A date already behind us is last season's, not the next one.
    return at && at.slice(0, 7) >= localToday().slice(0, 7)
      ? <div className="days word" title={o.expected}><b>{MONTHS[Number(at.slice(5, 7)) - 1]}</b>{at.slice(0, 4)}</div>
      : <div className="days none" title={o.expected}>لاحقاً</div>;
  }
  const d = daysLeft(o.deadline);
  if (d === null) return <div className="days none">{/rolling/i.test(o.deadline_text || "") ? "مفتوحة دايماً" : "بلا موعد"}</div>;
  if (d < 0) return <div className="days none">خلص موعدها</div>;
  if (d === 0) return <div className="days word soon"><b>اليوم</b>آخر يوم</div>;
  return <div className={"days " + urgency(d)}><b>{d}</b>{daysWord(d)}</div>;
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
  const s = stateOf(f, o.key);
  const items = o._k === "open" ? MENU : MENU.filter(([k]) => k === "later" || k === "ignored");
  return (
    <Menu className={"sbtn" + (s ? " on " + s : "")} button={<>{s ? STATE_LABEL[s] : "علّمها"}<Caret /></>}>
      {(close) => {
        const pick = (k: MarkState | "") => { close(); void f.setMark(o.key, k); };
        return <>
          {items.map(([k, label]) => (
            <button key={k} type="button" role="menuitemradio" aria-checked={s === k} onClick={() => pick(s === k ? "" : k)}>{label}</button>
          ))}
          {APPLIED_STATES.includes(s as MarkState) && <>
            <span className="mhead">بعد التقديم</span>
            {STAGES.map(([k, label]) => (
              <button key={k} type="button" role="menuitemradio" aria-checked={s === k} onClick={() => pick(s === k ? "applied" : k)}>{label}</button>
            ))}
          </>}
          {s && <button type="button" role="menuitem" className="clear" onClick={() => pick("")}>شيل العلامة</button>}
        </>;
      }}
    </Menu>
  );
}

interface RowProps { o: Item; f: Funding; me: string; onOpen: (key: string) => void; showNew?: boolean }

export function OpportunityRow({ o, f, me, onOpen, showNew = true }: RowProps) {
  const s = stateOf(f, o.key), m = f.marks[o.key], st = statusOf(f, o);
  const noteCount = f.notes.filter((n) => n.key === o.key).length;
  const list = f.tasks.filter((t) => t.key === o.key);
  const owner = f.owners[o.key];
  const isNew = showNew && !!f.data.today && o.first_seen === f.data.today;
  const kind = typeLabel(o.type);
  // "Not stated (…)" says nothing useful at a glance; the full text stays in the details.
  const gain = /^not stated/i.test(o.amount || "") ? "" : o.amount || o.why;
  // Our own work on it, shown only once there is some.
  const ours = [
    owner && `ماسكها ${nameFromEmail(owner, me)}`,
    APPLIED_STATES.includes(s as MarkState) && m?.at && `علّمناها يوم ${fmtDate(m.at)}`,
    list.length > 0 && `جهّزنا ${list.filter((t) => t.done).length} من ${list.length}`,
    noteCount > 0 && plural(noteCount, "ملاحظة وحدة", "ملاحظات"),
  ].filter(Boolean).join("، ");

  // The whole row opens the details, except clicks on its own buttons and links.
  const open = (e: React.MouseEvent) => { if (!(e.target as HTMLElement).closest("button,a,select,input,.smenu")) onOpen(o.key); };

  return (
    <article className="row" onClick={open}>
      <When o={o} />
      <div className="body">
        <h3 className="name"><button onClick={() => onOpen(o.key)}><bdi>{o.name || o.key}</bdi></button></h3>
        {(kind || o.organiser || isNew || o.flags?.length || o.source) && <p className="org"><Flags o={o} />{isNew && <span className="newdot">جديدة</span>}{kind && <span>{kind}{o.organiser ? " من" : ""}</span>}<bdi>{o.organiser}</bdi></p>}
        {gain && <p className="amt" dir="auto">{gain}</p>}
        {ours && <p className="ours">{ours}</p>}
      </div>
      <div className="stcol">
        {st && <span className={"st " + st.tone} title={o.apply_reason}>{st.label}</span>}
        {o.verification === "check" && <span className="chk">بدها تأكيد</span>}
      </div>
      <StatusMenu o={o} f={f} />
    </article>
  );
}
