import { useState, type FormEvent } from "react";
import type { Funding } from "../useFunding";
import { useToast } from "./Toast";
import type { Answer } from "../types";

const STARTER_QUESTIONS = [
  "شو المشكلة يلي عم نحلها؟",
  "شو الحل، وشو الجديد فيه؟",
  "مين فريقنا، وليش نحنا المناسبين؟",
  "مين زبائننا، وقديش كبير السوق؟",
  "شو وصلنا لهلأ؟ (مستخدمين، تجارب، أرقام)",
  "كيف رح نربح مصاري؟",
  "مين منافسينا، وشو بيميّزنا عنهن؟",
  "كيف رح نصرف التمويل؟",
  "شو الأثر الاجتماعي أو التعليمي؟",
];

async function copy(text: string, done: () => void) {
  try { await navigator.clipboard.writeText(text); done(); } catch { /* the browser refused; nothing to do */ }
}

/** The application kit: links to the files we reuse, and the answers to the questions every application asks. */
export function KitView({ f }: { f: Funding }) {
  return (
    <section className="kit">
      <p className="hint vhint">شغلات بنعيد استعمالها بكل تقديم. بتنحفظ لإلك ولعبير.</p>
      <Links f={f} />
      <Answers f={f} />
    </section>
  );
}

function Links({ f }: { f: Funding }) {
  const toast = useToast();
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");

  async function add(e: FormEvent) {
    e.preventDefault();
    if (await f.addLink(label, url)) { setLabel(""); setUrl(""); }
  }

  return (
    <div className="sec">
      <div className="sechead"><h3>ملفاتنا</h3><span className="hint">الـ deck، فيديو الديمو، الـ one-pager، صفحة المشروع</span></div>
      {f.links.length ? (
        <ul className="links">
          {f.links.map((l) => (
            <li key={l.id}>
              <a href={l.url} target="_blank" rel="noopener noreferrer" dir="auto">{l.label}</a>
              <span className="u" dir="ltr">{l.url.replace(/^https:\/\//, "")}</span>
              <button type="button" className="linkbtn" onClick={() => copy(l.url, () => toast("نسخت الرابط"))}>انسخ</button>
              <button type="button" className="x" aria-label={"امسح: " + l.label} onClick={() => f.removeLink(l.id)}>×</button>
            </li>
          ))}
        </ul>
      ) : <p className="hint">لسا ما في روابط. حط رابط الـ deck وفيديو الديمو، وبيطلعوا كمان جوّا تفاصيل كل فرصة.</p>}
      <form className="addrow wrap2" onSubmit={add}>
        <input maxLength={120} placeholder="الاسم، مثلاً: Pitch deck" aria-label="اسم الملف" value={label} onChange={(e) => setLabel(e.target.value)} required />
        <input type="url" dir="ltr" placeholder="https://" aria-label="الرابط" value={url} onChange={(e) => setUrl(e.target.value)} required />
        <button className="btn" type="submit">زيد</button>
      </form>
    </div>
  );
}

function Answers({ f }: { f: Funding }) {
  const [q, setQ] = useState("");
  const [newQ, setNewQ] = useState("");
  const [newA, setNewA] = useState("");
  const [adding, setAdding] = useState(false);
  const needle = q.trim().toLowerCase();
  const list = f.answers.filter((a) => !needle || (a.question + " " + a.answer).toLowerCase().includes(needle));
  const filled = f.answers.filter((a) => a.answer.trim()).length;

  async function add(e: FormEvent) {
    e.preventDefault();
    if (await f.addAnswers([{ question: newQ, answer: newA }])) { setNewQ(""); setNewA(""); setAdding(false); }
  }

  return (
    <div className="sec">
      <div className="sechead">
        <h3>بنك الأجوبة</h3>
        <span className="hint">{f.answers.length ? `جاوبنا على ${filled} من ${f.answers.length}` : ""}</span>
      </div>
      {f.answers.length > 3 && <input type="search" className="kitsearch" placeholder="دوّر بالأسئلة والأجوبة" aria-label="دوّر بالأجوبة" value={q} onChange={(e) => setQ(e.target.value)} />}
      {f.answers.length ? (
        <div className="answers">
          {list.map((a) => <AnswerCard key={a.id} a={a} f={f} />)}
          {!list.length && <p className="hint">ما في شي بيطابق البحث.</p>}
        </div>
      ) : (
        <p className="hint">
          لسا فاضي. اكتب جوابك مرة وحدة وانسخه لكل تقديم، أو{" "}
          <button type="button" className="linkbtn" onClick={() => f.addAnswers(STARTER_QUESTIONS.map((question) => ({ question })))}>حط الأسئلة يلي بتتكرر</button>{" "}
          وعبّي أجوبتها.
        </p>
      )}
      {adding ? (
        <form className="qform" onSubmit={add}>
          <input maxLength={300} placeholder="السؤال" aria-label="السؤال" value={newQ} onChange={(e) => setNewQ(e.target.value)} required autoFocus />
          <textarea placeholder="الجواب (فيك تعبّيه بعدين)" aria-label="الجواب" value={newA} onChange={(e) => setNewA(e.target.value)} />
          <div className="row2"><button className="btn main" type="submit">احفظ</button><button className="btn" type="button" onClick={() => setAdding(false)}>إلغاء</button></div>
        </form>
      ) : <button type="button" className="btn addq" onClick={() => setAdding(true)}>زيد سؤال</button>}
    </div>
  );
}

function AnswerCard({ a, f }: { a: Answer; f: Funding }) {
  const toast = useToast();
  const [edit, setEdit] = useState(false);
  const [question, setQuestion] = useState(a.question);
  const [answer, setAnswer] = useState(a.answer);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (await f.saveAnswer(a.id, question, answer)) setEdit(false);
  }

  if (edit) {
    return (
      <form className="qcard editing" onSubmit={save}>
        <input maxLength={300} aria-label="السؤال" value={question} onChange={(e) => setQuestion(e.target.value)} required />
        <textarea aria-label="الجواب" value={answer} onChange={(e) => setAnswer(e.target.value)} autoFocus />
        <div className="row2">
          <button className="btn main" type="submit">احفظ</button>
          <button className="btn" type="button" onClick={() => { setQuestion(a.question); setAnswer(a.answer); setEdit(false); }}>إلغاء</button>
          <button className="linkbtn danger" type="button" onClick={() => f.removeAnswer(a.id)}>امسح السؤال</button>
        </div>
      </form>
    );
  }
  return (
    <article className="qcard">
      <h4 dir="auto">{a.question}</h4>
      {a.answer ? <p dir="auto">{a.answer}</p> : <p className="hint">لسا ما في جواب.</p>}
      <div className="qacts">
        {a.answer && <button type="button" className="linkbtn" onClick={() => copy(a.answer, () => toast("نسخت الجواب"))}>انسخ الجواب</button>}
        <button type="button" className="linkbtn" onClick={() => setEdit(true)}>{a.answer ? "عدّل" : "اكتب الجواب"}</button>
      </div>
    </article>
  );
}
