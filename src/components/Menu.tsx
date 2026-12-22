import { useEffect, useRef, useState, type ReactNode } from "react";

/** A button with a small menu under it. Closes on Escape, on a click elsewhere, and after a choice. */
export function Menu({ label, button, className, up, children }: {
  label?: string;
  button: ReactNode;
  className: string;
  /** Opens above the button, for buttons at the bottom of the screen. */
  up?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener("pointerdown", away);
    addEventListener("keydown", esc);
    box.current?.querySelector<HTMLElement>("[role^=menuitem]")?.focus();
    return () => { document.removeEventListener("pointerdown", away); removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="smenu" ref={box}>
      <button ref={trigger} type="button" className={className} aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>{button}</button>
      {open && <div className={"mlist" + (up ? " up" : "")} role="menu">{children(() => setOpen(false))}</div>}
    </div>
  );
}

export const Caret = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
);
