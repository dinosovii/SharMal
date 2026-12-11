// "Report this listing" form on the property page.
import { useState, type FormEvent } from "react";
import { request } from "../auth";

const reasons = { RENTED: "It’s already rented", WRONG_INFO: "Price or details are wrong", SCAM: "It looks like a scam", OTHER: "Something else" };

export function ReportListing({ id }: { id: number }) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request("/api/reports", { listingId: id, ...Object.fromEntries(new FormData(e.currentTarget)) });
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  };

  if (sent) return <p className="notice" role="status">Thanks. We’ll check this listing.</p>;
  if (!open) return <button className="report-link" onClick={() => setOpen(true)}>Report this listing</button>;
  return (
    <form className="card roommate-form" onSubmit={submit}>
      <h3>Report this listing</h3>
      <label className="label">What’s wrong?
        <span className="field"><select name="reason">
          {Object.entries(reasons).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select></span>
      </label>
      <label className="label">Details (optional)
        <textarea name="detail" maxLength={500} rows={3} />
      </label>
      {error && <p className="notice" role="alert">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? "Please wait…" : "Send report"}</button>
      <button type="button" className="btn outline" onClick={() => setOpen(false)}>Cancel</button>
    </form>
  );
}
