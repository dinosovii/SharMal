// The home page.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useData } from "../api";
import { useExperience } from "../experience";
import { useAuth } from "../auth";
import { useLang } from "../i18n";
import type { Agent } from "./Agents";
import { Avatar, Icon, ListingCard, Picture, Screen, money } from "../ui";


const services = [
  { to: "/explore", icon: "search", tone: "blue", title: "Find a home", text: "Search homes by township, property type and budget." },
  { to: "/roommates", icon: "user", tone: "pink", title: "Find a roommate", text: "Share the rent with someone who suits you." },
  { to: "/compare", icon: "document", tone: "yellow", title: "Compare rooms", text: "See prices, bus stops, pros and cons side by side." },
  { to: "/agent-register", icon: "phone", tone: "green", title: "Become an agent", text: "Register to be listed as a rental agent." },
];

const steps: [string, string][] = [
  ["Find your home", "Pick a township, budget and home type."],
  ["Compare", "Weigh up rent, deposit, facilities and bus stops."],
  ["Contact the agent", "Call or message to confirm it’s still free."],
  ["Visit and settle in", "See the place before you pay anything."],
];

const reasons: [string, string, string][] = [
  ["check", "Simple", "Everything you need to find a rental in one place."],
  ["user", "Approved agents", "Agents are listed only after an admin approves them."],
  ["bus", "Easy commute", "See the nearest bus stop when a listing provides it."],
  ["document", "Fits your budget", "Filter and compare by monthly rent."],
];

function TrustedAgents() {
  const { t } = useLang();
  const { user } = useAuth();
  const [agents, setAgents] = useState<Agent[] | null>(null);
  useEffect(() => {
    fetch("/api/agents")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setAgents(j.data.filter((agent: Agent) => !/\(demo\)|\[demo\]/i.test(agent.name))))
      .catch(() => setAgents([]));
  }, []);
  return (
    <>
      <h2>{t("Approved agents")}</h2>
      {agents === null && <p className="muted" role="status">{t("Loading…")}</p>}
      {agents && !agents.length && <div className="card"><p className="muted">{t("No approved agents yet.")}</p></div>}
      <div className="grid">
        {agents?.map((a) => (
          <div className="card agent" key={a.id}>
            <Avatar id={a.id} photo={a.agentPhoto} agent />
            <h3>{a.name}</h3>
            <span className="tag green">✓ {t("Approved agent")}</span>
            {a.agentArea && <p className="muted">{a.agentArea}</p>}
            <Link className="btn outline" to={`/agents/${a.id}`}>{t("View profile")}</Link>
          </div>
        ))}
      </div>
      {!user?.agent && <Link className="btn become-agent" to="/agent-register">{t("Become an agent")}</Link>}
      {user?.agent && <Link className="btn outline become-agent" to={`/agents/${user.id}`}>{t("My agent profile")}</Link>}
    </>
  );
}

export function HomePage() {
  const { t } = useLang();
  const { user } = useAuth();
  const { listings, townships, loading, offline } = useData();
  const navigate = useNavigate();
  const { saved } = useExperience();
  const [search, setSearch] = useState({ township: "", type: "", max: "" });
  const actual = listings.filter(home => !home.isSample && !home.title.startsWith("[DEMO]") && home.status !== "RENTED");
  const cover = actual.find(home => home.photos.length > 0);
  const areas = townships.map(area => {
    const homes = actual.filter(home => home.township.id === area.id);
    return { ...area, count: homes.length, from: homes.length ? Math.min(...homes.map(home => home.monthlyRent)) : null };
  }).filter(area => area.count > 0);
  function findHomes(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const params = new URLSearchParams(Object.entries(search).filter(([, value]) => value));
    navigate(`/explore?${params}`);
  }
  // Listings marked available by the website appear first.
  const popular = listings
    .filter((l) => l.status !== "RENTED")
    .sort((a, b) => Number(Boolean(a.isSample)) - Number(Boolean(b.isSample)) || Number(b.status === "AVAILABLE") - Number(a.status === "AVAILABLE"))
    .slice(0, 3);

  return (
    <Screen title="Shar Mal">
      {user?.agent === "PENDING" && <p className="notice" role="status">{t("Your agent account is waiting for approval.")}</p>}
      {user?.agent === "PENDING_REAPPROVAL" && <p className="notice" role="status">{t("Your phone number or profile photo is waiting for administrator review. Renters cannot see your agent profile until that review is finished.")}</p>}

      <section className="land-hero">
        <div className="land-text">
          <p className="tagline">{user ? `${t("Welcome back")}, ${user.name.split(" ")[0]}.` : t("A place for your next chapter")}</p>
          <h2>{t("Find your next home in Yangon")}</h2>
          <p className="muted">{t("Browse homes by township, monthly budget, and commute.")}</p>
          <ul className="land-ticks">
            <li><Icon name="check" size={20} />{t("Near campus or work")}</li>
            <li><Icon name="check" size={20} />{t("Everything in one place")}</li>
          </ul>
          <div className="land-actions">
            <Link className="btn" to="/explore">{t("Explore housing")}</Link>
            <Link className="btn outline" to="/nearby">{t("Near my uni or work")}</Link>
          </div>
        </div>
        <div className={`land-art${cover ? " real-home-cover" : ""}`}>
          {cover ? <Link to={`/app/listing/id${String(cover.id).padStart(3, "0")}`} aria-label={`${t("View home")}: ${cover.title}`}>
            <Picture src={cover.photos[0].url} alt={cover.title} height={340} />
            <span className="cover-caption"><strong>{cover.title}</strong><span>{cover.township.name} · {money(cover.monthlyRent)} / {t("month")}</span><span>{t("View home")} ↗</span></span>
          </Link> : <img src="/figma/room.webp" alt="" />}
        </div>
      </section>

      <form className="home-search" role="search" aria-label={t("Find your next home")} onSubmit={findHomes}>
        <label>{t("Township")}<select value={search.township} onChange={e => setSearch({ ...search, township: e.target.value })}>
          <option value="">{t("Any township")}</option>{townships.map(area => <option key={area.id}>{area.name}</option>)}
        </select></label>
        <label>{t("Home type")}<select value={search.type} onChange={e => setSearch({ ...search, type: e.target.value })}>
          <option value="">{t("Any home type")}</option><option value="ROOM">{t("Room")}</option><option value="APARTMENT">{t("Apartment")}</option><option value="HOUSE">{t("House")}</option>
        </select></label>
        <label>{t("Monthly budget")}<select value={search.max} onChange={e => setSearch({ ...search, max: e.target.value })}>
          <option value="">{t("Any budget")}</option>{[150000,250000,500000,1000000].map(value => <option key={value} value={value}>{t("Up to")} {money(value)}</option>)}
        </select></label>
        <button className="btn" type="submit"><Icon name="search" size={20} />{t("Search homes")}</button>
      </form>
      <div className="browse-shortcuts"><span>{t("Start with")}</span>
        <Link to="/explore?type=ROOM&max=200000">{t("Rooms under 200,000")}</Link>
        <Link to="/explore?type=APARTMENT">{t("Apartments")}</Link>
        <Link to="/nearby">{t("Near campus or work")}</Link>
      </div>
      {!loading && !offline && actual.length > 0 && <p className="live-inventory"><span className="inventory-dot" aria-hidden="true" />{actual.length} {t(actual.length === 1 ? "home listed" : "homes listed")} · {t("Rent from")} {money(Math.min(...actual.map(home => home.monthlyRent)))} / {t("month")}</p>}

      <nav className="services" aria-label="Main services">
        {services.map((s) => (
          <Link key={s.to} className={`service ${s.tone}`} to={s.to}>
            <span className="service-icon"><Icon name={s.icon} /></span>
            <h3>{t(s.title)}</h3>
            <p className="muted">{t(s.text)}</p>
            <strong>{t("Get started")} →</strong>
          </Link>
        ))}
      </nav>

      <aside className="free-note" aria-label={t("Free to use")}>
        <p>{t("No fees to search, compare or contact agents.")}</p>
        <Link to="/pricing">{t("Advertising for landlords & agents")}</Link>
      </aside>

      <div className="section-head">
        <h2>{t("Homes to explore")}</h2>
        <p className="muted">{t("See the rent, deposit and details before you decide.")}</p>
      </div>
      {loading && !popular.length && <div className="grid loading-homes" role="status" aria-label={t("Loading homes")}>
        {[0,1,2].map(index => <div key={index} className="card loading-home" aria-hidden="true"><span /><i /><i /></div>)}
      </div>}
      <div className="grid">{popular.map((l) => <ListingCard key={l.id} listing={l} />)}</div>

      <section className="shortlist-banner">
        <div><p className="eyebrow">{t("A little less starting over")}</p><h2>{t("Keep the places you like.")}</h2><p className="muted">{t("Save homes as you browse, then compare your favourites in one place.")}</p></div>
        <Link className="btn" to="/saved">{t("Saved homes")}{saved.length ? ` (${saved.length})` : ""} <span aria-hidden="true">→</span></Link>
      </section>
      {areas.length > 0 && !offline && <section className="area-discovery">
        <div className="section-head"><h2>{t("Find your neighbourhood")}</h2><p className="muted">{t("Current listings, grouped by township.")}</p></div>
        <div className="area-grid">{areas.map(area => <Link key={area.id} className="area-tile" to={`/explore?township=${encodeURIComponent(area.name)}`}>
          <Icon name="pin" /><h3>{area.name}</h3><p>{area.count} {t(area.count === 1 ? "home listed" : "homes listed")}</p><strong>{t("From")} {money(area.from!)} / {t("month")}</strong><span aria-hidden="true">↗</span>
        </Link>)}</div>
      </section>}


      <div className="section-head">
        <h2>{t("How Shar Mal Works")}</h2>
        <p className="muted">{t("A simple way to compare rental information with less uncertainty.")}</p>
      </div>
      <ol className="steps">
        {steps.map(([title, text], i) => (
          <li className="card" key={title}><b>{i + 1}</b><h3>{t(title)}</h3><p className="muted">{t(text)}</p></li>
        ))}
      </ol>

      <section className="why">
        <div className="section-head">
          <h2>{t("Your new place. Your new chapter.")}</h2>
          <p className="muted">{t("We make finding a home easier.")}</p>
        </div>
        <div className="why-grid">
          {reasons.map(([icon, title, text]) => (
            <div className="card" key={title}><Icon name={icon} /><h3>{t(title)}</h3><p className="muted">{t(text)}</p></div>
          ))}
        </div>
      </section>

      <TrustedAgents />
    </Screen>
  );
}
