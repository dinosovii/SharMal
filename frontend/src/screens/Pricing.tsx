// Planned prices from the team's business model. Nothing is charged yet.
import { Link } from "react-router-dom";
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
  return (
    <div className="plans">
      {plans.map((p) => (
        <article className="card plan" key={p.name}>
          <h3>{p.name}</h3>
          <p className="price">
            <strong>{p.price.replace(" MMK", "")}</strong>
            <span>{p.price === "Free" ? "no charge" : `MMK ${p.per}`}</span>
          </p>
          {p.price !== "Free" && <span className="tag">Coming soon</span>}
          <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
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
  return (
    <div className="card price-table">
      <table>
        <caption>{title}</caption>
        <thead>
          <tr><td />{names.map((n) => <th key={n} scope="col">{n}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([label, ...values]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {values.map((v, i) => <td key={names[i]}>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pricing() {
  return (
    <Screen title="For landlords and agents" back>
      <section className="help-hero">
        <p className="renter-note">
          <strong>Looking for a home? You don’t pay anything.</strong> This page is only for people who want to advertise a property.
        </p>
        <span className="tag">Free during the pilot</span>
        <h2>Advertising prices</h2>
        <p className="muted">These paid plans are not available yet, and we don’t take any payments.</p>
        <button type="button" className="btn" onClick={() => document.getElementById("compare-prices")?.scrollIntoView({ behavior: "smooth" })}>
          Compare prices
        </button>
      </section>

      <div className="section-head">
        <h2>Promote a listing</h2>
        <p className="muted">Get more people to see your place.</p>
      </div>
      <Plans plans={promotions} />

      <div className="section-head">
        <h2>Agent plans</h2>
        <p className="muted">For agents who manage several places.</p>
      </div>
      <Plans plans={agentPlans} />

      <div className="section-head" id="compare-prices">
        <h2>Compare prices</h2>
        <p className="muted">See what each option costs and what you get.</p>
      </div>
      <Compare title="Listing promotion" names={["Boost", "Featured"]} rows={promotionRows} />
      <Compare title="Agent plans" names={["Starter", "Professional", "Agency"]} rows={agentRows} />

      <p className="muted center">
        Sponsored listings will be clearly labelled. Paying never gets a listing marked “Accepted”. Prices may change before launch.
      </p>
      <Link className="btn plans-cta" to="/agent-register">Register as an agent</Link>
    </Screen>
  );
}
