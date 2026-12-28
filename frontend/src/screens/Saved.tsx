import { Link } from "react-router-dom";
import { useData } from "../api";
import { useExperience, Heart, SaveHome } from "../experience";
import { useLang } from "../i18n";
import { Empty, ListingCard, Screen } from "../ui";

export function Saved() {
  const { saved } = useExperience();
  const { listings, loading, offline } = useData();
  const { t } = useLang();
  const homes = saved.flatMap(id => listings.find(listing => listing.id === id) ?? []);
  const unavailable = saved.filter(id => !homes.some(home => home.id === id));
  const comparable = homes.filter(home => home.status !== "RENTED").slice(0, 3);
  return <Screen title="Saved homes" back>
    <section className="saved-intro">
      <span className="saved-mark"><Heart filled /></span>
      <div><p className="eyebrow">{t("Your shortlist")}</p><h2>{t("Good places are worth keeping.")}</h2>
        <p className="muted">{t("Saved on this device. No account needed.")}</p></div>
      {comparable.length > 1 && <Link className="btn" to={`/compare?ids=${comparable.map(home => home.id).join(",")}`}>{t("Compare saved homes")}</Link>}
    </section>
    {loading ? <p role="status">{t("Loading…")}</p> : !saved.length ?
      <Empty title="Start your shortlist" text={t("Tap the heart on a home you like. You can find it here whenever you return.")} action="Explore housing" to="/explore" /> : <>
        <p className="results-summary" role="status">{homes.length} {t(homes.length === 1 ? "saved home found" : "saved homes found")}</p>
        <div className="grid">{homes.map(home => <ListingCard key={home.id} listing={home} />)}</div>
        {homes.length < saved.length && <p className="notice">{t(offline ? "Some saved homes cannot be checked while offline. Try again when connected." : "Some saved homes are no longer listed. Available homes are shown above.")}</p>}
        {!offline && unavailable.length > 0 && <div className="unavailable-saves">{unavailable.map(id => <div className="card" key={id}><p>{t("This saved home is no longer listed.")}</p><SaveHome id={id} title={t("Unavailable home")} /></div>)}</div>}
        {!homes.length && <Link className="btn outline" to="/explore">{t("Explore housing")}</Link>}
      </>}
  </Screen>;
}
