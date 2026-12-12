import { listingPath } from "../paths";
// Side-by-side comparison of up to three rentals.
import { Link, useSearchParams } from "react-router-dom";
import { useData, type Listing } from "../api";
import { useLang } from "../i18n";
import { ListingState, Screen, money, typeLabel } from "../ui";

const MAX = 3;

// Every point comes from the listing's own information, compared with the others picked.
function review(l: Listing, all: Listing[]) {
  const pros: string[] = [];
  const cons: string[] = [];
  let score = 0;
  const good = (text: string, points: number) => { pros.push(text); score += points; };

  const rents = all.map((x) => x.monthlyRent);
  const lowest = Math.min(...rents);
  if (l.monthlyRent === lowest && Math.max(...rents) !== lowest) good("Lowest rent", 3);
  else if (l.monthlyRent > lowest) cons.push(`${money(l.monthlyRent - lowest)} more per month than the cheapest`);

  const deposits = all.flatMap((x) => (x.deposit != null ? [x.deposit] : []));
  if (l.deposit == null) cons.push("Deposit not stated");
  else if (deposits.length > 1 && l.deposit === Math.min(...deposits) && Math.max(...deposits) !== l.deposit) good("Lowest deposit", 1);

  const counts = all.map((x) => x.facilities.length);
  if (l.facilities.length === Math.max(...counts) && Math.min(...counts) !== l.facilities.length) good("Most facilities", 1);
  else if (l.facilities.length < Math.max(...counts)) cons.push("Fewer facilities");

  if (l.nearestBusStop) good(`Bus stop: ${l.nearestBusStop}`, 1);
  else cons.push("Bus stop not provided");

  if (l.status === "AVAILABLE") good("Available according to website data", 2);
  else cons.push("Availability needs confirming");

  if (l.contactPhone) good("Phone number available", 1);
  else cons.push("No phone number");

  return { listing: l, pros, cons, score };
}

export function Compare() {
  const { t } = useLang();
  const { listings } = useData();
  const [params, setParams] = useSearchParams();
  const options = listings.filter((l) => l.status !== "RENTED");
  const ids = (params.get("ids") ?? "").split(",").map(Number).filter(Boolean);
  const picked = ids.flatMap((id) => options.find((l) => l.id === id) ?? []).slice(0, MAX);
  const set = (next: number[]) => setParams(next.length ? { ids: next.join(",") } : {}, { replace: true });
  const current = picked.map((l) => l.id);

  const results = picked.map((l) => review(l, picked));
  const top = Math.max(0, ...results.map((r) => r.score));
  const winners = results.filter((r) => r.score === top);
  const best = picked.length > 1 && winners.length === 1 ? winners[0] : null;

  const rows: [string, (l: Listing) => string][] = [
    ["Rent per month", (l) => money(l.monthlyRent)],
    ["Deposit", (l) => (l.deposit != null ? money(l.deposit) : "Not provided")],
    ["Nearest bus stop", (l) => l.nearestBusStop || "Not provided"],
    ["Township", (l) => l.township.name],
    ["Type", (l) => t(typeLabel[l.propertyType])],
    ["Facilities", (l) => l.facilities.join(", ") || "Not provided"],
  ];

  return (
    <Screen title="Compare rooms" back>
      <div className="card compare-pick">
        <p className="muted">Choose two or three places to compare.</p>
        {Array.from({ length: Math.min(MAX, picked.length + 1) }, (_, i) => (
          <label className="field" key={i}>
            <select aria-label={`Place ${i + 1}`} value={current[i] ?? ""}
              onChange={(e) => {
                const next = [...current];
                if (e.target.value) next[i] = Number(e.target.value);
                else next.splice(i, 1);
                set(next);
              }}>
              <option value="">{i < picked.length ? "Remove" : `Add place ${i + 1}`}</option>
              {options.filter((o) => o.id === current[i] || !current.includes(o.id)).map((o) => (
                <option key={o.id} value={o.id}>{o.title} · {money(o.monthlyRent)}</option>
              ))}
            </select>
          </label>
        ))}
      </div>

      {picked.length > 1 && (
        <>
          <section className="verdict" role="status">
            <h2>{best ? `Best-documented choice: ${best.listing.title}` : "It’s a close call"}</h2>
            <p>{best ? best.pros.join(" · ") : "These places score the same. Pick by location and price."}</p>
            <small>Based only on the listed information. Availability may change. Visit before you pay anything.</small>
          </section>

          <div className="card compare-table">
            <table>
              <thead>
                <tr><th />{picked.map((l) => <th key={l.id} scope="col">{l.title}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map(([label, value]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {picked.map((l) => <td key={l.id}>{value(l)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid">
            {results.map(({ listing: l, pros, cons }) => (
              <div className={best?.listing.id === l.id ? "card verdict-card best" : "card verdict-card"} key={l.id}>
                <h3>{l.title}</h3>
                <p className="price">{money(l.monthlyRent)} / month</p>
                <ListingState status={l.status} checked={l.lastCheckedAt} />
                <h4>Pros</h4>
                <ul className="pros">{pros.length ? pros.map((p) => <li key={p}>{p}</li>) : <li>None listed</li>}</ul>
                <h4>Cons</h4>
                <ul className="cons">{cons.length ? cons.map((c) => <li key={c}>{c}</li>) : <li>None found</li>}</ul>
                <Link className="btn" to={listingPath(l.id)}>{t("View")}</Link>
              </div>
            ))}
          </div>
        </>
      )}
    </Screen>
  );
}
