import { useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { authError } from "../useAuth";

type Mode = "in" | "up";

export function Login() {
  const [mode, setMode] = useState<Mode>("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; kind: "" | "bad" | "good" }>({ text: "", kind: "" });

  const switchMode = (m: Mode) => { setMode(m); setMsg({ text: "", kind: "" }); };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const addr = email.trim();
    if (!addr) return;
    setBusy(true);
    setMsg({ text: "عم يتأكد…", kind: "" });
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email: addr, password });
      setMsg(error ? { text: authError(error.message), kind: "bad" } : { text: "", kind: "" });
    } else {
      const { data, error } = await supabase.auth.signUp({ email: addr, password });
      if (error) setMsg({ text: authError(error.message), kind: "bad" });
      else if (!data.session) setMsg({ text: "إذا الإيميل مسموح، بعتنالك رابط تأكيد. افتحه وبعدين اكبس «دخول». وإذا كان عندك حساب قديم اكبس «دخول».", kind: "good" });
    }
    setBusy(false);
  }

  async function emailLink() {
    const addr = email.trim();
    if (!addr) { setMsg({ text: "اكتب إيميلك أول.", kind: "bad" }); return; }
    setMsg({ text: "عم ابعت…", kind: "" });
    const { error } = await supabase.auth.signInWithOtp({ email: addr, options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname } });
    setMsg(error ? { text: authError(error.message), kind: "bad" } : { text: "بعتنالك رابط عالإيميل. افتحه من نفس الجهاز.", kind: "good" });
  }

  return (
    <section className="wrap">
      <div className="login">
        <h2>فرص تمويل EduMind</h2>
        <p className="hint">صفحة خاصة بالفريق. ادخل بإيميلك وكلمة سر، وبيضل جهازك مسجّل دخول.</p>
        <div className="seg" role="group" aria-label="نوع الدخول">
          <button type="button" aria-pressed={mode === "in"} onClick={() => switchMode("in")}>دخول</button>
          <button type="button" aria-pressed={mode === "up"} onClick={() => switchMode("up")}>حساب جديد</button>
        </div>
        <form onSubmit={submit}>
          <label htmlFor="login-email">الإيميل</label>
          <input id="login-email" type="email" placeholder="you@example.com" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <label htmlFor="login-pass">كلمة السر</label>
          <input id="login-pass" type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="btn main" type="submit" disabled={busy}>{mode === "in" ? "دخول" : "سوّي الحساب"}</button>
        </form>
        <p className={"msg " + msg.kind} role="status">{msg.text}</p>
        <p className="alt"><button className="linkbtn" type="button" onClick={emailLink}>ابعتلي رابط دخول عالإيميل بدل كلمة السر</button></p>
      </div>
    </section>
  );
}
