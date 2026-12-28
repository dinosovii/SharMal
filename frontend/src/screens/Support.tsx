import { useRef, useState, type FormEvent } from "react";
import { request, useAuth } from "../auth";
import { useLang } from "../i18n";
import { Screen } from "../ui";

export function Support() {
  const { user } = useAuth();
  const { lang } = useLang();
  const my = lang === "my";
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ticket, setTicket] = useState<number | null>(null);
  const sending = useRef(false);
  const requestId = useRef(crypto.randomUUID());
  const result = useRef<HTMLDivElement>(null);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setBusy(true); setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const saved = await request("/api/support", { ...data, requestId: requestId.current });
      setTicket(saved.id);
      requestAnimationFrame(() => { result.current?.focus(); result.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); });
    } catch (err) { setError((err as Error).message); }
    finally { sending.current = false; setBusy(false); }
  }
  return <Screen title="Contact Shar Mal" back>
    <section className="card">
      <h2>{my ? "အကူအညီ" : "General support"}</h2>
      <p className="muted">{my ? "စာရင်းအချက်အလက်မှားနေခြင်း၊ အကောင့်ပြဿနာ သို့မဟုတ် ဝက်ဘ်ဆိုက်အသုံးပြုရခက်ခြင်းကို ဖောင်မှတစ်ဆင့် တင်ပြနိုင်ပါသည်။" : "Something wrong with a listing, your account or the website? Tell us what happened using the form below."}</p>
      <p className="support-expectation">{my ? "ပို့ပြီးလျှင် ticket နံပါတ်ကို သိမ်းထားပါ။ လက်ရှိတွင် အလိုအလျောက်ပြန်ကြားခြင်း မရှိသေးပါ။" : "You’ll receive a ticket number after submitting. Keep it for reference. Automated replies are not available yet."}</p>
      {!open && !ticket && <button className="btn" onClick={() => setOpen(true)}>{my ? "အကူအညီ တောင်းမည်" : "Open a support ticket"}</button>}
    </section>
    {ticket !== null ? <div className="card support-success" role="status" tabIndex={-1} ref={result}>
      <h2>{my ? "ပို့ပြီးပါပြီ" : "Ticket submitted"}</h2>
      <p>{my ? `သင့်တောင်းဆိုချက်ကို သိမ်းဆည်းပြီးပါပြီ။ Ticket #${ticket}` : `Your request has been saved. Ticket #${ticket}.`}</p>
      <p className="muted">{my ? "နောက်တစ်ကြိမ် ထပ်ပို့ရန် မလိုပါ။ အလိုအလျောက် ပြန်ကြားရေးဝန်ဆောင်မှု မဖွင့်ရသေးပါ။" : "You don’t need to submit it again. Automated replies are not available yet."}</p>
      <button className="btn outline" onClick={() => { setTicket(null); setOpen(false); requestId.current = crypto.randomUUID(); }}>{my ? "ပြီးပါပြီ" : "Done"}</button>
    </div> : open && <form className="card roommate-form" onSubmit={submit} aria-busy={busy}>
      <h2>{my ? "အကူအညီ တောင်းမည်" : "Open a support ticket"}</h2>
      <p className="muted">{my ? "သင့်တောင်းဆိုချက်ကို သိမ်းဆည်းမည်။ စကားဝှက်နှင့် ငွေပေးချေမှုအချက်အလက်များ မထည့်ပါနှင့်။" : "Requests are saved for admins to review. Don’t include passwords or payment details."}</p>
      <fieldset disabled={busy} className="support-fields">
        <label className="label">{my ? "အမည်" : "Name"}<span className="field"><input name="name" required maxLength={80} autoComplete="name" defaultValue={user?.name ?? ""} /></span></label>
        <label className="label">Email<span className="field"><input name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required maxLength={254} defaultValue={user?.email ?? ""} /></span></label>
        <label className="label">{my ? "ဖုန်း (မဖြည့်လည်းရသည်)" : "Phone (optional)"}<span className="field"><input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} pattern="[+0-9 ()-]{6,20}" placeholder="09 123 456 789" /></span></label>
        <label className="label">{my ? "အကြောင်းအရာ" : "Subject"}<span className="field"><input name="subject" required minLength={3} maxLength={120} /></span></label>
        <label className="label">{my ? "အသေးစိတ်" : "What happened?"}<textarea name="message" required minLength={10} maxLength={2000} rows={5} /></label>
      </fieldset>
      {error && <p role="alert" className="notice">{error} {my ? "သင်ဖြည့်ထားသောအချက်အလက်များ မပျောက်ပါ။" : "Your form details have been kept. You can retry safely."}</p>}
      <button className="btn" disabled={busy}>{busy ? (my ? "ပို့နေပါသည်…" : "Sending…") : (my ? "ပို့မည်" : "Submit ticket")}</button>
      <button type="button" className="btn outline" disabled={busy} onClick={() => setOpen(false)}>{my ? "မလုပ်တော့ပါ" : "Cancel"}</button>
    </form>}
  </Screen>;
}
