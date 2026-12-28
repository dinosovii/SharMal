import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useLang } from "./i18n";

const KEY = "sharmal.saved-homes.v1";
function readSaved(): number[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value) ? [...new Set(value.filter((id): id is number => Number.isSafeInteger(id) && id > 0))].slice(0, 100) : [];
  } catch { return []; }
}
interface Experience {
  saved: number[];
  toggleSaved: (id: number) => void;
  notify: (message: string) => void;
}
const ExperienceContext = createContext<Experience | null>(null);
export function ExperienceProvider({ children }: { children: ReactNode }) {
  const { t } = useLang();
  const [saved, setSaved] = useState(readSaved);
  const current = useRef(saved);
  const [message, setMessage] = useState<{ text: string; key: number } | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  function notify(text: string) {
    if (timeout.current) clearTimeout(timeout.current);
    setMessage({ text, key: Date.now() });
    timeout.current = setTimeout(() => setMessage(null), 4000);
  }
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== KEY && event.key !== null) return;
      current.current = readSaved(); setSaved(current.current);
    }
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener("storage", sync); if (timeout.current) clearTimeout(timeout.current); };
  }, []);
  function toggleSaved(id: number) {
    const removing = current.current.includes(id);
    if (!removing && current.current.length >= 100) { notify(t("You can save up to 100 homes.")); return; }
    const next = removing ? current.current.filter(value => value !== id) : [...current.current, id];
    current.current = next; setSaved(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      notify(t(removing ? "Removed from saved homes" : "Home saved. Find it in Saved homes."));
    } catch { notify(t("Updated for this visit. Browser storage is unavailable.")); }
  }
  return <ExperienceContext.Provider value={{ saved, toggleSaved, notify }}>
    {children}
    <div className="feedback-region" role="status" aria-live="polite" aria-atomic="true">
      {message && <div className="feedback-toast" key={message.key}><span aria-hidden="true">✓</span>{message.text}</div>}
    </div>
  </ExperienceContext.Provider>;
}
export function useExperience() {
  const value = useContext(ExperienceContext);
  if (!value) throw new Error("ExperienceProvider is missing");
  return value;
}
export function Heart({ filled = false }: { filled?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" /></svg>;
}
export function SaveHome({ id, title, compact = false }: { id: number; title: string; compact?: boolean }) {
  const { t } = useLang();
  const { saved, toggleSaved } = useExperience();
  const active = saved.includes(id);
  return <button type="button" className={`save-home${active ? " is-saved" : ""}${compact ? " compact" : ""}`} aria-pressed={active}
    aria-label={`${t(active ? "Remove saved home" : "Save home")}: ${title}`} title={t(active ? "Remove saved home" : "Save home")} onClick={() => toggleSaved(id)}>
    <Heart filled={active} />{!compact && <span>{t(active ? "Saved" : "Save home")}</span>}
  </button>;
}
