import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";

/** The signed-in email, or null. `ready` turns true once the saved session has been checked. */
export function useAuth() {
  const [me, setMe] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setMe(data.session?.user.email ?? null);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setMe(session?.user.email ?? null));
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, []);

  return { me, ready };
}

/** Turns a Supabase auth error into a short message in the page's own words. */
export function authError(message: string): string {
  if (/invalid login/i.test(message)) return "الإيميل أو كلمة السر غلط.";
  if (/already registered|already been registered/i.test(message))
    return "في حساب بهالإيميل. اكبس «دخول». وإذا دخلت قبل برابط الإيميل وما حطيت كلمة سر، اطلب رابط دخول وبعدين اضغط «كلمة السر» فوق.";
  if (/database error|signups not allowed|not allowed|otp_disabled/i.test(message)) return "الإيميل هاد مش مسموح.";
  if (/password/i.test(message)) return "كلمة السر لازم تكون 8 أحرف على الأقل.";
  if (/rate|too many|seconds/i.test(message)) return "محاولات كتير. استنى دقيقة وجرّب.";
  if (/email not confirmed/i.test(message)) return "الإيميل لسا ما انأكّد. افتح رابط التأكيد يلي وصلك.";
  return "ما زبط: " + message;
}
