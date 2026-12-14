// The floating robot button and its chat window.
import { useEffect, useRef, useState } from "react";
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
      "Rooms under 200,000", "Places in Hlaing", "How do I find a roommate?", "What does available according to website data mean?",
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
      "၂ သိန်းအောက် အခန်းများ", "လှိုင်မြို့နယ်က နေရာများ", "အခန်းဖော် ဘယ်လိုရှာရမလဲ", "လက်ခံပြီး ဆိုတာ ဘာလဲ",
      "ကမာရွတ်မှာ ဈေးသက်သာတဲ့ အခန်း", "အကျိုးဆောင်ကို ဘယ်လိုဆက်သွယ်ရမလဲ", "စပေါ်ငွေ ကြိုပေးရမလား", "နေရာတွေကို ဘယ်လိုနှိုင်းယှဉ်ရမလဲ",
    ],
  },
};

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
    <div className={open ? "assistant open" : "assistant"} ref={root} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      {open && (
        <section className="chat" role="dialog" aria-label="Shar Mal assistant">
          <header>
            <img src="/assistant.png" alt="" />
            <strong>{w.title}</strong>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant">✕</button>
          </header>
          <div className="chat-log" role="log">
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
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={w.placeholder} aria-label="Your question" maxLength={300} disabled={pending} autoFocus={window.matchMedia("(pointer: fine)").matches} />
            <button className="btn" type="submit" disabled={pending || !text.trim()}>{w.send}</button>
          </form>
        </section>
      )}
      <button type="button" className="chat-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Ask the assistant">
        <img src="/assistant.png" alt="" />
      </button>
    </div>
  );
}
