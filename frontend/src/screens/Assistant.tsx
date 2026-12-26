// The floating robot button and its chat window.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { Link } from "react-router-dom";
import { useData, useLoadAll } from "../api";
import { useLang } from "../i18n";
import { listingPath } from "../paths";
import { money } from "../ui";

type Message = { text: string; links?: { to: string; label: string }[]; mine?: boolean };

const words = {
  en: {
    greeting: "Hi, I’m the Shar Mal assistant. What would you like to know?",
    title: "Assistant",
    placeholder: "Ask a question…",
    send: "Send",
    error: "Sorry, I couldn’t reach the assistant. Please try again.",
    starters: [
      "Rooms under 200,000", "Places in Hlaing", "How do I find a roommate?", "How is availability checked?",
      "Cheapest room in Kamayut", "How do I contact the agent?", "Is it safe to pay a deposit?", "How do I compare places?",
    ],
  },
  my: {
    greeting: "မင်္ဂလာပါ။ Shar Mal အကူ ပါ။ ဘာသိချင်ပါသလဲ။",
    title: "အကူ",
    placeholder: "မေးခွန်း ရိုက်ထည့်ပါ…",
    send: "ပို့မည်",
    error: "အကူကို ဆက်သွယ်၍ မရပါ။ ထပ်ကြိုးစားပါ။",
    starters: [
      "၂ သိန်းအောက် အခန်းများ", "လှိုင်မြို့နယ်က နေရာများ", "အခန်းဖော် ဘယ်လိုရှာရမလဲ", "အခန်းလွတ်ရှိမရှိ ဘယ်လိုစစ်သလဲ",
      "ကမာရွတ်မှာ ဈေးသက်သာတဲ့ အခန်း", "အကျိုးဆောင်ကို ဘယ်လိုဆက်သွယ်ရမလဲ", "စပေါ်ငွေ ကြိုပေးရမလား", "နေရာတွေကို ဘယ်လိုနှိုင်းယှဉ်ရမလဲ",
    ],
  },
};

// The launcher can be dragged anywhere. It snaps to the nearest side edge and remembers where it was left.
const BUTTON = 60;
const TAP_SLOP = 5;
const SPOT_KEY = "sharmal.assistant.position";
type Spot = { edge: "left" | "right"; y: number };

const edgeGap = () => (window.innerWidth >= 768 ? 28 : 16);
const clampY = (y: number) => Math.min(Math.max(y, 8), Math.max(8, window.innerHeight - BUTTON - 8));

function loadSpot(): Spot | null {
  try {
    const saved = JSON.parse(localStorage.getItem(SPOT_KEY) ?? "null");
    if ((saved?.edge === "left" || saved?.edge === "right") && Number.isFinite(saved.y)) return { edge: saved.edge, y: saved.y };
  } catch { /* storage unavailable or damaged: use the default place */ }
  return null;
}

function saveSpot(spot: Spot) {
  try { localStorage.setItem(SPOT_KEY, JSON.stringify(spot)); } catch { /* private mode: the position just isn't remembered */ }
}

export function Assistant() {
  const { listings } = useData();
  const { lang } = useLang();
  const w = words[lang];
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [pending, setPending] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const loadAll = useLoadAll();
  const [spot, setSpot] = useState<Spot | null>(loadSpot);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [view, setView] = useState({ w: window.innerWidth, h: window.innerHeight });
  const session = useRef<{ id: number; sx: number; sy: number; ox: number; oy: number; moved: boolean; x: number; y: number } | null>(null);
  const justDragged = useRef(false);

  // Keep the launcher on screen when the window is resized or the phone is turned.
  useEffect(() => {
    const onResize = () => setView({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, []);

  useEffect(() => {
    if (spot && clampY(spot.y) !== spot.y) {
      const next = { ...spot, y: clampY(spot.y) };
      setSpot(next);
      saveSpot(next);
    }
  }, [view, spot]);

  function dragStart(e: ReactPointerEvent<HTMLButtonElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (session.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    session.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: box.left, oy: box.top, moved: false, x: box.left, y: box.top };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function dragMove(e: ReactPointerEvent<HTMLButtonElement>) {
    const d = session.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.moved && Math.hypot(dx, dy) < TAP_SLOP) return;
    d.moved = true;
    d.x = Math.min(Math.max(d.ox + dx, 0), Math.max(0, window.innerWidth - BUTTON));
    d.y = clampY(d.oy + dy);
    setDrag({ x: d.x, y: d.y });
  }

  function dragEnd(e: ReactPointerEvent<HTMLButtonElement>) {
    const d = session.current;
    if (!d || d.id !== e.pointerId) return;
    session.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (!d.moved) return;
    // The click that follows a drag must not open the chat.
    justDragged.current = true;
    setTimeout(() => { justDragged.current = false; }, 0);
    // Uses the last place seen while dragging, because a cancelled pointer reports no position.
    const next: Spot = { edge: d.x + BUTTON / 2 < window.innerWidth / 2 ? "left" : "right", y: clampY(d.y) };
    setDrag(null);
    setSpot(next);
    saveSpot(next);
  }

  function toggle() {
    if (justDragged.current) return;
    setOpen(!open);
  }

  // Where the launcher sits, and which way the chat opens from it.
  const edge = drag ? (drag.x + BUTTON / 2 < view.w / 2 ? "left" : "right") : spot?.edge ?? "right";
  const top = drag ? drag.y : spot ? clampY(spot.y) : null;
  const left = drag ? drag.x : edge === "left" ? edgeGap() : view.w - BUTTON - edgeGap();
  const roomAbove = (top ?? 0) - 12;
  const roomBelow = view.h - (top ?? 0) - BUTTON - 12;
  const wide = view.w >= 768;
  const chatHeight = Math.min(560, view.h - 130);
  const below = wide && top !== null && roomAbove < chatHeight && roomBelow > roomAbove;
  const placed: CSSProperties | undefined = top === null ? undefined : {
    left,
    right: "auto",
    bottom: "auto",
    // The CSS clamp also keeps it clear of the notch and home bar on phones.
    top: "min(max(" + top + "px, calc(env(safe-area-inset-top, 0px) + 8px)), calc(100dvh - " + (BUTTON + 8) + "px - env(safe-area-inset-bottom, 0px)))",
  };
  const chatStyle: CSSProperties | undefined = wide && top !== null ? { maxHeight: Math.max(220, below ? roomBelow : roomAbove) } : undefined;
  const classes = ["assistant", open && "open", top !== null && "placed", drag && "dragging", edge === "left" && "left", below && "below"].filter(Boolean).join(" ");

  useEffect(() => {
    if (open) loadAll();
  }, [open, loadAll]);

  // On phones the chat fills the part of the screen the keyboard leaves free.
  useEffect(() => {
    if (!open) return;
    const view = window.visualViewport;
    const fit = () => {
      root.current?.style.setProperty("--view-top", `${view?.offsetTop ?? 0}px`);
      root.current?.style.setProperty("--view-height", `${view?.height ?? window.innerHeight}px`);
      end.current?.scrollIntoView({ block: "nearest" });
    };
    fit();
    view?.addEventListener("resize", fit);
    view?.addEventListener("scroll", fit);
    document.documentElement.classList.add("chat-open");
    return () => {
      view?.removeEventListener("resize", fit);
      view?.removeEventListener("scroll", fit);
      document.documentElement.classList.remove("chat-open");
    };
  }, [open]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, open]);

  // Four suggestions the person hasn't asked yet. They come round again once all are used.
  const asked = new Set(messages.filter((m) => m.mine).map((m) => m.text));
  const unused = w.starters.filter((s) => !asked.has(s));
  const suggestions = (unused.length ? unused : w.starters).slice(0, 4);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || pending) return;
    const history = [
      ...messages.slice(-5).map((message) => ({
        role: message.mine ? "user" : "assistant",
        content: message.text.slice(0, message.mine ? 300 : 1500),
      })),
      { role: "user", content: q },
    ];
    setMessages((m) => [...m, { text: q, mine: true }]);
    setText("");
    setPending(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
        signal: AbortSignal.timeout(25000),
      });
      if (!response.ok) throw new Error(`Assistant request failed (${response.status})`);
      const result = await response.json();
      if (typeof result.data?.text !== "string" || !Array.isArray(result.data?.listingIds)) {
        throw new Error("Assistant returned an invalid response");
      }
      const links = result.data.listingIds.flatMap((id: unknown) => {
        const listing = listings.find((item) => item.id === id);
        return listing
          ? [{ to: listingPath(listing.id), label: `${listing.title} · ${money(listing.monthlyRent)}` }]
          : [];
      });
      setMessages((m) => [...m, { text: result.data.text, links }]);
    } catch {
      setMessages((m) => [...m, { text: w.error }]);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={classes} style={placed} ref={root} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      {open && (
        <section className="chat" style={chatStyle} role="dialog" aria-label="Shar Mal assistant">
          <header>
            <img src="/assistant.png" alt="" />
            <strong>{w.title}</strong>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant">✕</button>
          </header>
          <div className="chat-log" role="log" aria-live="polite" aria-relevant="additions">
            {[{ text: w.greeting } as Message, ...messages].map((m, i) => (
              <div key={i} className={m.mine ? "bubble mine" : "bubble"}>
                <p>{m.text}</p>
                {m.links?.map((l) => (
                  <Link key={l.to} to={l.to} onClick={() => setOpen(false)}>{l.label}</Link>
                ))}
              </div>
            ))}
            <div className="starters">
              {suggestions.map((s) => <button type="button" key={s} disabled={pending} onClick={() => ask(s)}>{s}</button>)}
            </div>
            {pending && <p className="muted" role="status">{lang === "my" ? "စဉ်းစားနေသည်…" : "Thinking…"}</p>}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(text); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={w.placeholder} aria-label="Your question" maxLength={300} enterKeyHint="send" autoComplete="off" disabled={pending} autoFocus={window.matchMedia("(pointer: fine)").matches} />
            <button className="btn" type="submit" disabled={pending || !text.trim()}>{w.send}</button>
          </form>
        </section>
      )}
      <button type="button" className="chat-button" onClick={toggle} onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd} aria-expanded={open} aria-label="Ask the assistant">
        <img src="/assistant.png" alt="" draggable={false} />
      </button>
    </div>
  );
}
