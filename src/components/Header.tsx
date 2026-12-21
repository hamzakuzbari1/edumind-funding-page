import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Funding } from "../useFunding";
import { MONTHS, daysLeft, fmtDate, localToday, urgency } from "../lib/dates";
import { stateOf } from "../selectors";
import type { View } from "../types";

interface HeaderProps {
  f: Funding;
  me: string;
  onSignOut: () => void;
  onPassword: () => void;
  onOpen: (key: string) => void;
  onGoto: (v: View) => void;
}

export function Header({ f, me, onSignOut, onPassword, onOpen, onGoto }: HeaderProps) {
  const { data } = f;
  const stamp = data.generated_at ? `آخر فحص للموظف: ${fmtDate(data.generated_at)} الساعة ${data.generated_at.slice(11, 16)}. بيدوّر بماليزيا وسوريا والمنطقة العربية وعالمياً.` : "";
  return (
    <header className="top">
      <div className="wrap">
        <div className="toprow">
          <div>
            <h1>فرص تمويل EduMind</h1>
            <p className="updated">{f.state === "loading" ? "عم يحمّل…" : f.state === "error" ? "ما قدرت حمّل البيانات: " + f.error : stamp}</p>
          </div>
          <div className="who">
            <span dir="ltr">{me}</span>
            <button onClick={onPassword}>كلمة السر</button>
            <button onClick={onSignOut}>طلاع</button>
          </div>
        </div>
        {f.state === "ready" && <>
          <Summary f={f} me={me} />
          <Runway f={f} onOpen={onOpen} onGoto={onGoto} />
        </>}
      </div>
    </header>
  );
}

function Summary({ f, me }: { f: Funding; me: string }) {
  const { data, items } = f;
  const open = data.open.filter((o) => !["ignored", "later"].includes(stateOf(f, o.key)));
  const urgent = open.filter((o) => { const d = daysLeft(o.deadline); return d !== null && d >= 0 && d <= 14; }).length;
  const today = data.updates.filter((u) => u.date === data.today).length;
  const applied = items.filter((o) => stateOf(f, o.key) === "applied").length;
  const mine = items.filter((o) => f.owners[o.key] === me && stateOf(f, o.key) !== "ignored").length;
  return (
    <p className="summary">
      عنا <b className="num">{open.length}</b> فرصة مفتوحة،{" "}
      {urgent ? <><b className="hot num">{urgent}</b> منها موعدها خلال أسبوعين.</> : "ولا وحدة موعدها خلال أسبوعين."}{" "}
      {today ? <>الموظف لقى <b className="num">{today}</b> تحديث اليوم.</> : "ما في تحديثات اليوم."}
      {applied ? <> قدّمنا على <b className="num">{applied}</b>.</> : null}
      {mine ? <> إنت ماسك <b className="num">{mine}</b>.</> : null}
    </p>
  );
}

const SPAN = 120, LANE_H = 40, LANES = 5;

/** A four-month strip: today on the right, each upcoming deadline placed by how far away it is. */
function Runway({ f, onOpen, onGoto }: { f: Funding; onOpen: (k: string) => void; onGoto: (v: View) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const W = Math.max(width, 300);
  const LW = W < 480 ? 112 : W < 700 ? 132 : 176;
  const candidates = f.data.open.filter((o) => stateOf(f, o.key) !== "ignored");
  const placed = candidates
    .map((o) => ({ o, d: daysLeft(o.deadline) }))
    .filter((x): x is { o: typeof x.o; d: number } => x.d !== null && x.d >= 0 && x.d <= SPAN)
    .sort((a, b) => a.d - b.d);

  const ends: number[] = Array(LANES).fill(-1e9);
  const marks = placed.map((x) => {
    const px = 10 + (x.d / SPAN) * (W - 20);
    const flip = px + LW > W - 4;
    const a = flip ? px - LW : px, b = flip ? px : px + LW;
    let lane = ends.findIndex((e) => e < a - 6);
    if (lane < 0) lane = ends.indexOf(Math.min(...ends));
    ends[lane] = b;
    return { ...x, px, flip, lane };
  });
  const used = marks.length ? Math.max(...marks.map((m) => m.lane)) + 1 : 1;

  const ticks: Array<{ label: string; right: number }> = [];
  const [ty, tm, td] = localToday().split("-").map(Number);
  for (let i = 1; i <= SPAN; i++) {
    const dt = new Date(Date.UTC(ty, tm - 1, td + i));
    const right = 10 + (i / SPAN) * (W - 20);
    if (dt.getUTCDate() === 1 && right > 54) ticks.push({ label: MONTHS[dt.getUTCMonth()], right });
  }
  const later = candidates.filter((o) => { const d = daysLeft(o.deadline); return d === null || d > SPAN; }).length;

  return (
    <section className="runway" aria-labelledby="rw-title">
      <div className="rwhead">
        <h2 id="rw-title">المواعيد الجاية خلال 4 شهور</h2>
        <span className="hint">اليوم عاليمين، وكل ما رحت شمال بيبعد الموعد.</span>
      </div>
      <div className="rw" ref={wrap}>
        <div className="rwi" style={{ width: W, height: 44 + used * LANE_H + 10 }}>
          <div className="axis" />
          <span className="tick now" style={{ right: 8 }}>اليوم</span>
          {ticks.map((t) => <span key={t.label + t.right} className="tick" style={{ right: t.right }}>{t.label}</span>)}
          {marks.map((m) => {
            const own = f.owners[m.o.key] || ["applied", "interested"].includes(stateOf(f, m.o.key));
            const base: CSSProperties = { ...(m.flip ? { left: W - m.px } : { right: m.px }), bottom: 32 + m.lane * LANE_H + 12, maxWidth: LW };
            const style = { ...base, "--h": `${13 + m.lane * LANE_H}px` } as CSSProperties;
            return (
              <button key={m.o.key} className={`mk ${urgency(m.d)}${m.flip ? " flip" : ""}${own ? " mine" : ""}`} style={style} onClick={() => onOpen(m.o.key)} title={m.o.name}>
                <span className="lb" dir="auto">{m.o.name || m.o.key}</span>
                <span className="dd">{m.d === 0 ? "آخر يوم اليوم" : m.d === 1 ? "باقي يوم" : `باقي ${m.d} يوم`}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="rwfoot">
        {!placed.length && "ما في ولا موعد خلال 4 شهور. "}
        {later ? <>في كمان {later} فرص موعدها أبعد أو مفتوحة دايماً. <button onClick={() => onGoto("open")}>شوفها بالقائمة</button></> : "النقطة الصفرا يعني حدا منا ماسكها أو علّمها."}
      </div>
    </section>
  );
}
