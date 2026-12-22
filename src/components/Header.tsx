import { useState } from "react";
import type { Funding } from "../useFunding";
import { MONTHS, PRIORITY_DAYS, daysWord, fmtDate, localToday, urgency } from "../lib/dates";
import { nameFromEmail, oppCount } from "../lib/text";
import { Flags } from "./Flag";
import { deadlines, listRows, priorities, statusOf } from "../selectors";
import type { View } from "../types";

const TITLES: Record<View, [string, string]> = {
  open: ["الفرص", ""],
  priority: ["أولوية", `بتسكّر خلال ${PRIORITY_DAYS} يوم ولسا ما قدّمنا عليها.`],
  mine: ["شغلي", "الفرص يلي إنت ماسكها. بتغيّر مين ماسك الفرصة من تفاصيلها."],
  interested: ["مهتمين", "يلي حاططينها بعينكن ولسا ما قدّمتوا."],
  applied: ["قدّمنا", "كل يلي قدّمتوا عليه، وشو صار بعده."],
  later: ["للمستقبل", "يلي أجّلتوها، والبرامج يلي بتناسبنا ودورتها الجاية لسا ما فتحت."],
  updates: ["التحديثات", "كل شي تغيّر بالفرص، يوم بيوم."],
  kit: ["عدّة التقديم", "شغلات بنعيد استعمالها بكل تقديم. بتنحفظ لإلك ولعبير."],
  reports: ["التقارير اليومية", "ملخّص كل يوم اشتغل فيه الموظف."],
  closed: ["مستبعدة ومنتهية", "يلي ما بتناسبنا أو خلص موعدها، مع السبب."],
  ignored: ["تجاهلناها", "الموظف بيضل يفحصها بس ما بيطلعها بالمستعجل."],
};

/** The section's name, with one plain sentence under it. */
export function PageHead({ f, me, view }: { f: Funding; me: string; view: View }) {
  const { data } = f;
  const [title, about] = TITLES[view];
  const summary = () => {
    const rows = listRows("open", f, me);
    const can = rows.filter((o) => o.apply === "yes").length;
    const fresh = rows.filter((o) => o.first_seen === data.today).length;
    return `${oppCount(rows.length)} مفتوحة${fresh && fresh < rows.length ? `، ${fresh} منها جديدة اليوم` : ""}.${can ? ` فينا نقدّم على ${can}.` : ""}`;
  };
  const day = data.generated_at.slice(0, 10), time = data.generated_at.slice(11, 16);
  return (
    <header className="phd">
      <div>
        <h1>{title}</h1>
        <p>{f.state === "loading" ? "عم يحمّل…" : f.state === "error" ? "ما قدرت حمّل البيانات: " + f.error : about || summary()}</p>
      </div>
      {f.state === "ready" && day && <span className="stamp">آخر تحديث {day === localToday() ? "اليوم" : fmtDate(day)} {time}</span>}
    </header>
  );
}

/** Closing within a month, not applied to yet, and nothing bars us: what to work on now. */
export function Priority({ f, me, onOpen }: { f: Funding; me: string; onOpen: (key: string) => void }) {
  const priority = priorities(f, me);
  const next = deadlines(f, me)[0];
  return (
    <section className="prio">
      {priority.length ? (
        <ul>
          {priority.map(({ o, d }) => {
            const tasks = f.tasks.filter((t) => t.key === o.key);
            const owner = f.owners[o.key];
            const before = o.ask?.ours || o.ask?.missing;
            const work = [
              owner ? `ماسكها ${nameFromEmail(owner, me)}` : "ما حدا ماسكها لسا",
              tasks.length > 0 && `جهّزنا ${tasks.filter((t) => t.done).length} من ${tasks.length}`,
            ].filter(Boolean).join("، ");
            return (
              <li key={o.key} className={urgency(d)}>
                <div className="days"><b>{d === 0 ? "اليوم" : d}</b>{d === 0 ? "آخر يوم" : daysWord(d)}</div>
                <div className="body">
                  <h2 className="name"><button type="button" onClick={() => onOpen(o.key)}><bdi>{o.name || o.key}</bdi></button></h2>
                  {before && <p className="before">قبل ما نقدّم: {before}</p>}
                  <p className="org"><Flags o={o} />{work}</p>
                </div>
                <div className="pbtns">
                  <button type="button" className="btn main" onClick={() => onOpen(o.key)}>جهّزها</button>
                  <button type="button" className="btn" onClick={() => void f.setMark(o.key, "applied")}>قدّمنا</button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : <p className="calm">ما في شي مستعجل.{next ? ` أقرب موعد بعد ${next.d} ${daysWord(next.d)}.` : ""}</p>}
    </section>
  );
}

/** One row of cards fits this many. */
const FIRST = 4;

/** The nearest deadlines as equal cards, soonest first. */
export function Deadlines({ f, me, onOpen }: { f: Funding; me: string; onOpen: (key: string) => void }) {
  const [all, setAll] = useState(false);
  const due = deadlines(f, me);
  if (!due.length) return null;
  return (
    <section className="due" aria-labelledby="due-title">
      <div className="duehead">
        <h2 id="due-title">المواعيد الجاية</h2>
        {due.length > FIRST && <button type="button" className="linkbtn" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "أقربهن بس" : `كل المواعيد (${due.length})`}</button>}
      </div>
      <div className="cards">
        {(all ? due : due.slice(0, FIRST)).map(({ o, d }) => {
          const st = statusOf(f, o);
          const [, m, day] = o.deadline!.split("-").map(Number);
          return (
            <button key={o.key} type="button" className={"card " + urgency(d)} onClick={() => onOpen(o.key)}>
              <span className="left">{d === 0 ? <b>اليوم</b> : <><b>{d}</b> {daysWord(d)}</>}</span>
              <span className="when">{day} {MONTHS[m - 1]}</span>
              <span className="cflags"><Flags o={o} /></span>
              <span className="cname" dir="auto">{o.name || o.key}</span>
              {st && <span className={"st " + st.tone}>{st.label}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
