import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Logo } from "../ui";
import { store, useLang } from "../i18n";

const SPLASH_MS = 4000;

export function Welcome() {
  const { t } = useLang();
  const navigate = useNavigate();
  // Moves on by itself; tapping skips the wait.
  useEffect(() => {
    const timer = setTimeout(() => navigate("/language", { replace: true }), SPLASH_MS);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <Link className="screen splash" to="/language" aria-label="Get started">
      <img className="splash-bg" src="/figma/splash-bg.webp" alt="" />
      <img className="splash-room" src="/figma/room.webp" alt="" />
      <div className="splash-text">
        <h1>{t("Welcome to")}<br />Shar Mal</h1>
        <p lang="my">ရှာမယ်နဲ့စိတ်ချစွာရှာစို့</p>
      </div>
      <span className="splash-progress" aria-hidden="true"><i style={{ animationDuration: `${SPLASH_MS}ms` }} /></span>
    </Link>
  );
}

export function Language() {
  const { lang, setLang, t } = useLang();
  const navigate = useNavigate();
  const options = [
    { id: "en" as const, name: "English", sub: "English language" },
    { id: "my" as const, name: "Burmese", sub: "Myanmar language" },
  ];
  return (
    <div className="screen language">
      <main>
        <Logo big />
        <h1>{t("Select language")}</h1>
        <p className="lead">{t("Choose the language you want to use in Shar Mal.")}</p>
        {options.map((o) => (
          <label key={o.id} className={lang === o.id ? "option selected" : "option"}>
            <span className={`flag flag-${o.id}`}><img src={`/figma/flag-${o.id}.svg`} alt="" /></span>
            <span className="row-text"><strong>{o.name}</strong><small>{lang === o.id ? "Selected" : o.sub}</small></span>
            <input type="radio" name="lang" checked={lang === o.id} onChange={() => setLang(o.id)} />
          </label>
        ))}
      </main>
      <div className="bottom-action">
      <button className="btn" onClick={() => { store.set("sharmal.onboarded", "1"); navigate("/"); }}>
        {t("Continue")}
      </button>
      </div>
    </div>
  );
}
