import { useState } from "react";
import { Link } from "react-router-dom";
import { SaveHome, useExperience } from "./experience";
import { useLang } from "./i18n";
import { listingPath } from "./paths";

export function ListingActions({ id, title }: { id: number; title: string }) {
  const { t } = useLang();
  const { notify } = useExperience();
  const [busy, setBusy] = useState(false);
  const [manualLink, setManualLink] = useState("");
  async function share() {
    if (busy) return;
    setBusy(true);
    const url = new URL(listingPath(id), window.location.origin).href;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(url);
      notify(t("Link copied. Send it to someone you trust."));
    } catch { setManualLink(url); }
    finally { setBusy(false); }
  }
  return <div className="listing-actions-wrap">
    <div className="listing-actions">
      <SaveHome id={id} title={title} />
      <button className="quiet-action" onClick={share} disabled={busy} type="button">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M5 12v8h14v-8" /></svg>{t(busy ? "Please wait…" : "Copy link")}
      </button>
      <Link className="quiet-action" to={`/compare?ids=${id}`}>{t("Compare rooms")} ↗</Link>
    </div>
    {manualLink && <label className="manual-share">{t("Copy this link to share the home")}<input type="url" value={manualLink} readOnly onFocus={event => event.currentTarget.select()} /></label>}
  </div>;
}
