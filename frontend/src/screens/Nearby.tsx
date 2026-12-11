// Find rentals closest to a university or workplace.
import { lazy, Suspense, useMemo, useState } from "react";
import { useData } from "../api";
import { store, useLang } from "../i18n";
import { distance, listingPoint, universities, workAreas, type Point } from "../places";
import { ListingCard, Screen } from "../ui";

const NearbyMap = lazy(() => import("./NearbyMap").then((m) => ({ default: m.NearbyMap })));

type Who = "student" | "worker";
interface Choice { who: Who; name: string; at: Point }

// Remembered on this device only.
function saved(): Choice | null {
  try {
    return JSON.parse(store.get("sharmal.place") ?? "null");
  } catch {
    return null;
  }
}

export function Nearby() {
  const { t } = useLang();
  const { listings } = useData();
  const [choice, setChoice] = useState(saved);
  const [who, setWho] = useState<Who>(choice?.who ?? "student");
  const [error, setError] = useState("");
  const places = who === "student" ? universities : workAreas;

  const choose = (name: string, at: Point) => {
    const next = { who, name, at };
    setChoice(next);
    setError("");
    store.set("sharmal.place", JSON.stringify(next));
  };

  const locate = () => {
    if (!navigator.geolocation) return setError("Your browser can’t share your location. Tap the map instead.");
    navigator.geolocation.getCurrentPosition(
      (p) => choose("My location", [p.coords.latitude, p.coords.longitude]),
      () => setError("Couldn’t get your location. Tap the map instead."),
      { timeout: 10000 },
    );
  };

  // Nearest first once a spot is chosen.
  const nearby = useMemo(() => {
    const all = listings.flatMap((l) => {
      const where = l.status === "RENTED" ? null : listingPoint(l);
      return where ? [{ listing: l, ...where, km: choice ? distance(choice.at, where.at) : 0 }] : [];
    });
    return all.sort((a, b) => a.km - b.km);
  }, [listings, choice]);
  const onMap = useMemo(
    () => nearby.map((n) => ({ id: n.listing.id, at: n.at, title: n.listing.title, label: `${Math.round(n.listing.monthlyRent / 1000)}k` })),
    [nearby],
  );
  const known = choice && places.some((p) => p.name === choice.name);

  return (
    <Screen title="Near my uni or work" back>
      <div className="card nearby-pick">
        <div className="who" role="group" aria-label={t("I am a")}>
          {(["student", "worker"] as const).map((w) => (
            <button type="button" key={w} className={w === who ? "btn" : "btn outline"} aria-pressed={w === who} onClick={() => setWho(w)}>
              {t(w === "student" ? "I’m a student" : "I’m working")}
            </button>
          ))}
        </div>
        <label className="label">{t(who === "student" ? "Your university" : "Where you work")}
          <span className="field">
            <select
              value={known ? choice.name : ""}
              onChange={(e) => {
                const p = places.find((x) => x.name === e.target.value);
                if (p) choose(p.name, p.at);
              }}
            >
              <option value="" disabled>{t("Choose one")}</option>
              {places.map((p) => <option key={p.name}>{p.name}</option>)}
            </select>
          </span>
        </label>
        <p className="muted">{t("Not in the list? Tap your spot on the map, or")}</p>
        <button type="button" className="btn outline" onClick={locate}>{t("Use my current location")}</button>
        {error && <p className="notice" role="alert">{t(error)}</p>}
      </div>

      <Suspense fallback={<div className="real-map" />}>
        <NearbyMap place={choice?.at ?? null} placeLabel={t(who === "student" ? "My uni" : "My work")} listings={onMap}
          onPick={(at) => choose("Spot on the map", at)} />
      </Suspense>

      <div className="section-head">
        <h2>{t(choice ? "Nearest places first" : "Choose your place to see the nearest rentals")}</h2>
        {choice && <p className="muted">{t("Distance from")} {t(choice.name)} · {t("straight line")}</p>}
      </div>
      {choice && (
        <div className="grid">
          {nearby.map((n) => (
            <div className="near-item" key={n.listing.id}>
              <span className="distance">
                {n.rough && "≈ "}{n.km < 1 ? `${Math.round(n.km * 100) * 10} m` : `${n.km.toFixed(1)} km`} {t("away")}
              </span>
              <ListingCard listing={n.listing} />
            </div>
          ))}
        </div>
      )}
      <small className="muted">{t("Demo listings use example positions.")}</small>
    </Screen>
  );
}
