// Planned prices from the team's business model. Nothing is charged yet.
import { Link } from "react-router-dom";
import { useLang } from "../i18n";
import { Screen } from "../ui";

const promotions = [
  { name: "Basic", price: "Free", per: "", features: ["Standard listing", "Contact details shown"] },
  { name: "Boost", price: "5,000 MMK", per: "for 7 days", features: ["Sponsored placement", "View statistics"] },
  { name: "Featured", price: "15,000 MMK", per: "for 30 days", features: ["Place in the Featured section", "Performance report"] },
];

const agentPlans = [
  { name: "Starter", price: "15,000 MMK", per: "per month", features: ["10 active listings", "1 boost included", "Basic analytics", "1 staff account"] },
  { name: "Professional", price: "35,000 MMK", per: "per month", features: ["30 active listings", "5 boosts included", "Advanced analytics", "1 staff account", "Priority support"] },
  { name: "Agency", price: "75,000 MMK", per: "per month", features: ["100 active listings", "15 boosts included", "Advanced analytics", "Multiple staff accounts", "Priority support"] },
];

function Plans({ plans }: { plans: typeof promotions }) {
  const { t } = useLang();
  return (
    <div className="plans">
      {plans.map((p) => (
        <article className="card plan" key={p.name}>
          <h3>{t(p.name)}</h3>
          <p className="price">
            <strong>{t(p.price.replace(" MMK", ""))}</strong>
            <span>{t(p.price === "Free" ? "no charge" : `MMK ${p.per}`)}</span>
          </p>
          {p.price !== "Free" && <span className="tag">{t("Coming soon")}</span>}
          <ul>{p.features.map((f) => <li key={f}>{t(f)}</li>)}</ul>
        </article>
      ))}
    </div>
  );
}

// Each row: what is being compared, then Boost and Featured, or Starter, Professional and Agency.
const promotionRows = [
  ["Price", "5,000 MMK", "15,000 MMK"],
  ["How long", "7 days", "30 days"],
  ["Cost per day", "About 714 MMK", "500 MMK"],
  ["Where it shows", "Sponsored placement", "Featured section"],
  ["What you get back", "View statistics", "Performance report"],
];
const agentRows = [
  ["Price per month", "15,000 MMK", "35,000 MMK", "75,000 MMK"],
  ["Active listings", "10", "30", "100"],
  ["Cost per listing", "1,500 MMK", "About 1,167 MMK", "750 MMK"],
  ["Boosts included", "1", "5", "15"],
  ["Analytics", "Basic", "Advanced", "Advanced"],
  ["Staff accounts", "1", "1", "Multiple"],
  ["Priority support", "No", "Yes", "Yes"],
];

function Compare({ title, names, rows }: { title: string; names: string[]; rows: string[][] }) {
  const { t } = useLang();
  return (
    <div className="card price-table">
      <table>
        <caption>{t(title)}</caption>
        <thead>
          <tr><td />{names.map((n) => <th key={n} scope="col">{t(n)}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([label, ...values]) => (
            <tr key={label}>
              <th scope="row">{t(label)}</th>
              {values.map((v, i) => <td key={names[i]}>{t(v)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pricing() {
  const { t } = useLang();
  return (
    <Screen title="For landlords and agents" back>
      <section className="help-hero">
        <p className="renter-note">
          <strong>{t("Looking for a home? You don’t pay anything.")}</strong> {t("This page is only for people who want to advertise a property.")}
        </p>
        <span className="tag">{t("Free during the pilot")}</span>
        <h2>{t("Advertising prices")}</h2>
        <p className="muted">{t("These paid plans are not available yet, and we don’t take any payments.")}</p>
        <button type="button" className="btn" onClick={() => document.getElementById("compare-prices")?.scrollIntoView({ behavior: "smooth" })}>
          {t("Compare prices")}
        </button>
      </section>

      <div className="section-head">
        <h2>{t("Promote a listing")}</h2>
        <p className="muted">{t("Get more people to see your place.")}</p>
      </div>
      <Plans plans={promotions} />

      <div className="section-head">
        <h2>{t("Agent plans")}</h2>
        <p className="muted">{t("For agents who manage several places.")}</p>
      </div>
      <Plans plans={agentPlans} />

      <div className="section-head" id="compare-prices">
        <h2>{t("Compare prices")}</h2>
        <p className="muted">{t("See what each option costs and what you get.")}</p>
      </div>
      <Compare title="Listing promotion" names={["Boost", "Featured"]} rows={promotionRows} />
      <Compare title="Agent plans" names={["Starter", "Professional", "Agency"]} rows={agentRows} />

      <p className="muted center">
        {t("Sponsored listings will be clearly labelled. Paying does not confirm a property or its availability. Prices may change before launch.")}
      </p>
      <Link className="btn plans-cta" to="/agent-register">{t("Register as an agent")}</Link>
    </Screen>
  );
}
