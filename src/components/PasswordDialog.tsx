import { useEffect, useRef, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { authError } from "../useAuth";
import { useToast } from "./Toast";

export function PasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const toast = useToast();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { setPassword(""); setError(""); d.showModal(); }
    if (!open && d.open) d.close();
  }, [open]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) { setError("8 أحرف على الأقل."); return; }
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) { setError(authError(err.message)); return; }
    onClose();
    toast("انحفظت كلمة السر. فيك تدخل فيها من أي جهاز.");
  }

  return (
    <dialog ref={ref} onClose={onClose}>
      <form onSubmit={save}>
        <h2>كلمة السر</h2>
        <p className="hint">حطّ كلمة سر جديدة، وبتدخل فيها بعدين بدون رابط. 8 أحرف على الأقل.</p>
        <input type="password" autoComplete="new-password" minLength={8} required aria-label="كلمة السر الجديدة" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
        <p className="msg bad" role="status">{error}</p>
        <div className="row2">
          <button className="btn main" type="submit" disabled={busy}>احفظ</button>
          <button className="btn" type="button" onClick={onClose}>إلغاء</button>
        </div>
      </form>
    </dialog>
  );
}
