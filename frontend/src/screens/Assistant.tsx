// The floating robot button and its chat window.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "../api";
import { useLang } from "../i18n";
import { answer, type Reply } from "../assistant";

type Message = Reply & { mine?: boolean };

const words = {
  en: {
    greeting: "Hi, I’m the Shar Mal assistant. What would you like to know?",
    title: "Assistant",
    placeholder: "Ask a question…",
    send: "Send",
    starters: [
      "Rooms under 200,000", "Places in Hlaing", "How do I find a roommate?", "What does Accepted mean?",
      "Cheapest room in Kamayut", "How do I contact the agent?", "Is it safe to pay a deposit?", "How do I compare places?",
    ],
  },
  my: {
    greeting: "မင်္ဂလာပါ။ Shar Mal အကူ ပါ။ ဘာသိချင်ပါသလဲ။",
    title: "အကူ",
    placeholder: "မေးခွန်း ရိုက်ထည့်ပါ…",
    send: "ပို့မည်",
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
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, open]);

  // Four suggestions the person hasn't asked yet. They come round again once all are used.
  const asked = new Set(messages.filter((m) => m.mine).map((m) => m.text));
  const unused = w.starters.filter((s) => !asked.has(s));
  const suggestions = (unused.length ? unused : w.starters).slice(0, 4);

  function ask(question: string) {
    const q = question.trim();
    if (!q) return;
    setMessages((m) => [...m, { text: q, mine: true }, answer(q, listings, lang)]);
    setText("");
  }

  return (
    <div className="assistant" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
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
              {suggestions.map((s) => <button type="button" key={s} onClick={() => ask(s)}>{s}</button>)}
            </div>
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(text); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={w.placeholder} aria-label="Your question" maxLength={300} autoFocus />
            <button className="btn" type="submit">{w.send}</button>
          </form>
        </section>
      )}
      <button type="button" className="chat-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Ask the assistant">
        <img src="/assistant.png" alt="" />
      </button>
    </div>
  );
}
