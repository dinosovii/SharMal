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
          <p className="price">{p.price} {p.per && <small className="muted">{p.per}</small>}</p>
          {p.price !== "Free" && <span className="tag">Coming soon</span>}
          <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
        </article>
      ))}
    </div>
  );
}

export function Pricing() {
  return (
    <Screen title="Pricing" back>
      <section className="help-hero">
        <span className="tag">Free during the pilot</span>
        <h2>Plans for landlords and agents</h2>
        <p className="muted">Searching for a home is always free. These paid plans are not available yet, and we don’t take any payments.</p>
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

      <p className="muted center">
        Sponsored listings will be clearly labelled. Paying never gets a listing marked “Accepted”. Prices may change before launch.
      </p>
      <Link className="btn plans-cta" to="/agent-register">Register as an agent</Link>
    </Screen>
  );
}
