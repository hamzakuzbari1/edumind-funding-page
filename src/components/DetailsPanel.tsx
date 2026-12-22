import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Funding } from "../useFunding";
import { daysLeft, daysWord, fmtDate } from "../lib/dates";
import { gcalUrl, downloadIcs } from "../lib/ics";
import { Markdown } from "../lib/markdown";
import { nameFromEmail, safeUrl } from "../lib/text";
import { stateOf } from "../selectors";
import { APPLIED_STATES, APPLY_LABEL, STATE_LABEL, VERIFY_LABEL, type Item, type MarkState } from "../types";
import { MarkButton, STAGES } from "./OpportunityRow";
import { useToast } from "./Toast";
import { Flags, openToText } from "./Flag";

const STARTER_TASKS = [
  "نقرا الشروط والأسئلة الشائعة كاملة",
  "نتأكد إنو السوريين أو المقيمين بماليزيا بيحقلهن يقدّموا",
  "نجهّز وصف المشروع بالإنكليزي",
  "نجهّز الـ pitch deck",
  "نجهّز فيديو الديمو",
  "نقدّم قبل الموعد بيومين",
];

interface Props { o: Item; f: Funding; me: string; onClose: () => void }

export function DetailsPanel({ o, f, me, onClose }: Props) {
  const closeBtn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);

  // Open: lock page scroll, move focus into the panel, and give focus back to what opened it on close.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    document.body.classList.add("lock");
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", onKey);
    return () => {
      document.body.classList.remove("lock");
      removeEventListener("keydown", onKey);
      if (before && document.contains(before)) before.focus();
    };
  }, [onClose]);

  // A different opportunity opens from the top.
  useEffect(() => { panel.current?.scrollTo({ top: 0 }); }, [o.key]);

  const url = safeUrl(o.link);
  const s = stateOf(f, o.key), m = f.marks[o.key];
  const d = daysLeft(o.deadline);
  const hasDeadline = !!o.deadline && d !== null && d >= 0;
  const ver = o.verification ? VERIFY_LABEL[o.verification] : undefined;
  const applied = APPLIED_STATES.includes(s as MarkState);

  const facts: Array<[string, string, string?]> =
    o._k === "open" ? [
      ...(o.apply ? [["فينا نقدّم؟", APPLY_LABEL[o.apply], o.apply_reason] as [string, string, string?]] : []),
      ["الموعد", o.deadline_text || "—", d !== null && d >= 0 ? (d === 0 ? "اليوم آخر يوم" : `باقي ${d} ${daysWord(d)}`) : ""],
      ["التمويل", o.amount || "—"], ["حصة من الشركة؟", o.equity || "—"],
      ["التأكد", ver ? ver[0] : o.verification || "—"], ["قديش بتناسبنا", o.fit ? o.fit + " من 5" : "—"],
      ["المنطقة", o.region || "—"], ["مفتوحة لمين؟", openToText(o) || "—"], ["آخر فحص", fmtDate(o.last_checked) || "—"],
    ] : o._k === "watch" ? [
      ["بيفتح تقريباً", o.expected || "—"], ["ليش بتناسبنا", o.why || "—"], ["آخر فحص", fmtDate(o.last_checked) || "—"],
    ] : [
      ["السبب", o.reason || "—"], ["آخر فحص", fmtDate(o.last_checked) || "—"],
    ];

  return (
    <>
      <div className="shade" onClick={onClose} />
      <aside className="panel" ref={panel} role="dialog" aria-modal="true" aria-labelledby="p-title">
        <div className="phead">
          <div style={{ flex: 1 }}>
            <h2 id="p-title" dir="auto">{o.name || o.key}</h2>
            <div className="org" dir={/[\u0600-\u06FF]/.test(o.organiser ?? "") ? "rtl" : "ltr"}><Flags o={o} />{o.organiser}</div>
          </div>
          <button ref={closeBtn} className="close" onClick={onClose} aria-label="سكّر">×</button>
        </div>

        <div className="pbody">
          <div className="pacts">
            {url && <a className="btn main" href={url} target="_blank" rel="noopener noreferrer">الموقع الرسمي ↗</a>}
            {o._k === "open" && <MarkButton className="btn" f={f} k={o.key} state="interested" label="مهتمين" />}
            {o._k === "open" && (
              <button className="btn" aria-pressed={applied} onClick={() => f.setMark(o.key, applied ? "" : "applied")}>{applied ? "✓ " : ""}قدّمنا</button>
            )}
            <MarkButton className="btn" f={f} k={o.key} state="later" label="للمستقبل" />
            {s === "ignored"
              ? <button className="btn" onClick={() => f.setMark(o.key, "")}>رجّعها</button>
              : <MarkButton className="btn" f={f} k={o.key} state="ignored" label="تجاهل" />}
            {m?.state && <span className="hint">{nameFromEmail(m.by, me)} حطّها بـ «{STATE_LABEL[m.state]}» يوم {fmtDate(m.at)}</span>}
          </div>

          {applied && (
            <div className="stages" role="group" aria-label="شو صار بعد التقديم">
              <span className="hint">شو صار بعد التقديم؟</span>
              {STAGES.map(([k, label]) => <MarkButton key={k} className="btn" f={f} k={o.key} state={k} label={label} />)}
            </div>
          )}

          <div className="facts">
            {facts.map(([k, v, extra]) => (
              <div key={k} className={"fact" + (v.length > 40 || (extra?.length ?? 0) > 40 ? " wide" : "") + (k === "فينا نقدّم؟" ? " apply " + o.apply : "")}>
                <span>{k}</span><b dir="auto">{v}</b>{extra ? <small>{extra}</small> : null}
              </div>
            ))}
          </div>

          {o._k === "open" && o.ask && <AskBox ask={o.ask} />}

          {o._k !== "closed" && (
            <div className="work">
              <OwnerBox o={o} f={f} me={me} hasDeadline={hasDeadline} />
              <Checklist o={o} f={f} />
            </div>
          )}

          {o._k !== "closed" && (
            <div className="kitstrip">
              <span className="hint">ملفاتنا:</span>
              {f.links.length
                ? f.links.map((l) => <a key={l.id} className="chip" href={l.url} target="_blank" rel="noopener noreferrer" dir="auto">{l.label}</a>)
                : <span className="hint">لسا ما حطّينا روابط.</span>}
              <a className="linkbtn" href="#kit">{f.links.length ? "بنك الأجوبة" : "زيد ملفاتنا"}</a>
            </div>
          )}

          <div className="md">
            {o.detail
              ? <Markdown text={o.detail} skipLog />
              : <>
                <h3>الشروط</h3>
                <p dir="auto">{o.eligibility || o.why || o.reason || "—"}</p>
                <p className="hint">الشرح الكامل (التمويل، الشروط، طريقة التقديم، وأدلة إنها موثوقة) بينزل مع تحديث الموظف الجاي.</p>
              </>}
          </div>

          {!!o.changes?.length && (
            <div className="sec">
              <h3>سجل التحديثات</h3>
              <ul className="log">
                {o.changes.map((c, i) => <li key={i}><time>{fmtDate(c.date)}</time><span dir="auto">{c.text}</span></li>)}
              </ul>
            </div>
          )}

          <Notes o={o} f={f} me={me} />
        </div>
      </aside>
    </>
  );
}

/** What is still unclear about our eligibility, with a message we can copy and send ourselves. */
function AskBox({ ask }: { ask: NonNullable<Item["ask"]> }) {
  const toast = useToast();
  const url = safeUrl(ask.to);
  const copy = async () => {
    try { await navigator.clipboard.writeText(ask.question!); toast("نسخت السؤال. الصقه وابعته للجهة."); }
    catch { toast("ما قدرت انسخ. علّم النص وانسخه بإيدك."); }
  };
  return (
    <div className="sec ask">
      <h3>شو الناقص لنعرف إذا فينا نقدّم</h3>
      {ask.missing && <p>{ask.missing}</p>}
      {ask.ours && <p><b>علينا نحنا:</b> {ask.ours}</p>}
      {ask.question && <>
        <blockquote dir="ltr" lang="en">{ask.question}</blockquote>
        <div className="askfoot">
          <button type="button" className="btn" onClick={copy}>انسخ السؤال</button>
          {ask.to && <span className="hint">ابعتوه لـ {url ? <a href={url} target="_blank" rel="noopener noreferrer">صفحة الجهة</a> : <bdi>{ask.to}</bdi>}</span>}
        </div>
      </>}
    </div>
  );
}

function OwnerBox({ o, f, me, hasDeadline }: { o: Item; f: Funding; me: string; hasDeadline: boolean }) {
  const now = f.owners[o.key] ?? "";
  const list = [...new Set([...(f.members.length ? f.members : [me]), now].filter(Boolean))];
  return (
    <div className="sec owner">
      <h3>مين ماسكها</h3>
      <select aria-label="مين ماسكها" value={now} onChange={(e) => f.setOwner(o.key, e.target.value)}>
        <option value="">ما حدا لسا</option>
        {list.map((e) => <option key={e} value={e}>{e === me ? "أنا" : nameFromEmail(e, me)}</option>)}
      </select>
      {hasDeadline && (
        <div>
          <div className="calbtns">
            <a className="btn" href={gcalUrl({ ...o, deadline: o.deadline as string })} target="_blank" rel="noopener noreferrer">زيدها لـ Google Calendar</a>
            <button className="btn" onClick={() => downloadIcs([{ ...o, deadline: o.deadline as string }], `${o.key}.ics`)}>حمّل ملف للتقويم</button>
          </div>
          <p className="hint" style={{ marginTop: 8 }}>ملف التقويم فيه تذكير قبل الموعد بأسبوع.</p>
        </div>
      )}
    </div>
  );
}

function Checklist({ o, f }: { o: Item; f: Funding }) {
  const [text, setText] = useState("");
  const list = f.tasks.filter((t) => t.key === o.key);
  const done = list.filter((t) => t.done).length;

  async function add(e: FormEvent) {
    e.preventDefault();
    if (await f.addTasks(o.key, [text])) setText("");
  }

  return (
    <div className="sec">
      <div className="sechead"><h3>شو بدنا نجهّز</h3><span className="hint">{list.length ? `جهّزنا ${done} من ${list.length}` : ""}</span></div>
      <ul className="tasks">
        {list.length ? list.map((t) => (
          <li key={t.id} className={t.done ? "done" : ""}>
            <label>
              <input type="checkbox" checked={t.done} onChange={(e) => f.toggleTask(t.id, e.target.checked)} />
              <span dir="auto">{t.text}</span>
            </label>
            <button className="x" aria-label={"امسح: " + t.text} onClick={() => f.removeTask(t.id)}>×</button>
          </li>
        )) : (
          <li style={{ display: "block" }}>
            <p className="hint">
              لسا ما في قائمة. زيد شغلات بإيدك، أو{" "}
              <button className="linkbtn" onClick={() => f.addTasks(o.key, STARTER_TASKS)}>حط القائمة الأساسية</button>{" "}
              (شروط، أهلية، وصف، deck، ديمو).
            </p>
          </li>
        )}
      </ul>
      <form className="addrow" onSubmit={add}>
        <input maxLength={300} placeholder="زيد شغلة، مثلاً: فيديو ديمو دقيقتين" aria-label="شغلة جديدة" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn" type="submit">زيد</button>
      </form>
    </div>
  );
}

function Notes({ o, f, me }: { o: Item; f: Funding; me: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const list = f.notes.filter((n) => n.key === o.key).sort((a, b) => String(a.at).localeCompare(String(b.at)));

  async function save() {
    if (!text.trim()) return;
    setBusy(true);
    if (await f.addNote(o.key, text)) setText("");
    setBusy(false);
  }

  return (
    <div className="sec">
      <h3>ملاحظاتنا</h3>
      <div className="notes">
        {list.length ? list.map((n) => (
          <div className="note" key={n.id}>
            <div className="by">
              <span>{nameFromEmail(n.by, me)}، {fmtDate(n.at)}</span>
              {n.by && n.by === me && <button onClick={() => f.removeNote(n.id)}>امسح</button>}
            </div>
            <p dir="auto">{n.text}</p>
          </div>
        )) : <p className="hint">ما في ملاحظات لسا.</p>}
      </div>
      <textarea placeholder="اكتب ملاحظة: شو ناقصنا، شو حكينا معهن، شو لازم نسأل…" aria-label="ملاحظة جديدة" value={text} onChange={(e) => setText(e.target.value)} />
      <div style={{ display: "flex", gap: 10, marginTop: 8, alignItems: "center", flexWrap: "wrap" }}>
        <button className="btn main" disabled={busy} onClick={save}>احفظ الملاحظة</button>
        <span className="hint">بيشوفها كل مين إلو وصول للصفحة، والموظف اليومي بيحاول يجاوب على أسئلتها.</span>
      </div>
    </div>
  );
}
