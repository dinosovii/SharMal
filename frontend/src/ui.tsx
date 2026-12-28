import { SaveHome, Heart, useExperience } from "./experience";
import { useState } from "react";
import { listingPath } from "./paths";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useData, type Listing } from "./api";
import { useAuth } from "./auth";
import { useLang } from "./i18n";

// Icons and artwork exported from the Figma file live in public/figma.
export const Icon = ({ name, size = 24 }: { name: string; size?: number }) => (
  <img className="icon" src={`/figma/${name}.svg`} alt="" style={{ width: size, height: size }} />
);

export const Logo = ({ big }: { big?: boolean }) => (
  <span className={big ? "logo logo-big" : "logo"}><img src="/figma/logo.webp" alt="Shar Mal" /></span>
);

const tabs = [
  { to: "/", label: "Home", icon: "nav-home" },
  { to: "/explore", label: "Explore", icon: "nav-explore" },
  { to: "/townships", label: "Townships", icon: "nav-townships" },
  { to: "/saved", label: "Saved", icon: "heart" },
  { to: "/profile", label: "Profile", icon: "nav-profile" },
];

export function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <button className="lang-switch" onClick={() => setLang(lang === "en" ? "my" : "en")}
      aria-label={lang === "en" ? "Switch to Burmese" : "Switch to English"}>
      {lang === "en" ? "မြန်မာ" : "English"}
    </button>
  );
}

const footerLinks: [string, [string, string][]][] = [
  ["Explore", [["/explore", "Find a home"], ["/saved", "Saved homes"], ["/compare", "Compare rooms"], ["/roommates", "Find a roommate"], ["/townships", "Townships"], ["/nearby", "Near my uni or work"]]],
  ["For agents", [["/agent-register", "Become an agent"], ["/pricing", "Prices for landlords"]]],
  ["Support", [["/help", "Help center"], ["/about", "About us"], ["/support", "Contact Shar Mal"], ["/privacy", "Privacy policy"]]],
];

function Footer() {
  const { t } = useLang();
  return (
    <footer className="footer">
      <div className="footer-brand">
        <Logo />
        <p className="muted">{t("Find rooms and apartments in Yangon by township, budget and commute.")}</p>
      </div>
      {footerLinks.map(([title, links]) => (
        <nav key={title} aria-label={title}>
          <h3>{t(title)}</h3>
          {links.map(([to, label]) => <Link key={to} to={to}>{t(label)}</Link>)}
        </nav>
      ))}
      <small className="muted">© {new Date().getFullYear()} Shar Mal. {t("Some listings are marked demo/sample records; check each listing’s status and details.")}</small>
    </footer>
  );
}

export function Screen({ title, back, nav = true, action, children }: {
  title: string; back?: boolean; nav?: boolean; action?: ReactNode; children: ReactNode;
}) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t } = useLang();
  const { offline } = useData();
  const { user } = useAuth();
  const { saved } = useExperience();
  const moreMenu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (!moreMenu.current?.contains(event.target as Node)) moreMenu.current?.removeAttribute("open");
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);
  // A page opened directly has no history to go back to.
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/"));

  return (
    <div className={nav ? "screen page has-nav" : "screen page"}>
      <header className="topbar">
        {back ? (
          <button className="back" onClick={goBack} aria-label="Back"><Icon name="back" /></button>
        ) : (
          <Link to="/" aria-label="Shar Mal home"><Logo /></Link>
        )}
        <h1>{t(title)}</h1>
        <span className="topbar-end">{action ?? (nav && <LangSwitch />)}</span>
      </header>
      {offline && <p className="notice" role="status">Can’t reach the server. Showing sample listings.</p>}
      <main>{children}</main>
      {pathname !== "/" && <Link className="btn outline home-link" to="/">{t("Back to home")}</Link>}
      {nav && <Footer />}
      {/* Bottom pill on phones (main screens only), top bar on desktop (every screen). */}
      <nav className={nav ? "tabbar" : "tabbar desktop-only"} aria-label="Main">
        <Link className="brand desktop-only" to="/" aria-label="Shar Mal home"><Logo /></Link>
        {tabs.map(({ to, label, icon }) => {
          const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
          return (
            // Primary browsing stays visible; profile is reached through the account control on desktop.
            <NavLink key={to} className={`tab${to === "/profile" ? " phone-tab" : ""}${to === "/townships" ? " township-tab" : ""}`} to={to} end={to === "/"} aria-label={t(label)}>
              {icon === "heart" ? <Heart filled={active} /> : <Icon name={active ? `${icon}-on` : icon} />}<span>{t(label)}{to === "/saved" && saved.length > 0 ? ` (${saved.length})` : ""}</span>
            </NavLink>
          );
        })}
        <details ref={moreMenu} className="nav-more desktop-only" onKeyDown={event => { if (event.key === "Escape") { event.currentTarget.open = false; event.currentTarget.querySelector("summary")?.focus(); } }}>
          <summary aria-label={t("More")} title={t("More")}>
            <svg className="nav-menu-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
          </summary>
          <div className="nav-dropdown" onClick={event => { const link = (event.target as HTMLElement).closest("a"); if (link) event.currentTarget.closest("details")?.removeAttribute("open"); }}>
            <NavLink to="/about">{t("About us")}</NavLink>
            <NavLink to="/townships">{t("Townships")}</NavLink>
            <NavLink to="/pricing">{t("For landlords")}</NavLink>
            <NavLink to="/help">{t("Help center")}</NavLink>
            <NavLink to="/support">{t("Contact Shar Mal")}</NavLink>
            <NavLink to="/agent-register">{t("Become an agent")}</NavLink>
          </div>
        </details>
        <span className="nav-spacer desktop-only" />
        {!user && <NavLink className="nav-signup desktop-only" to="/signup">{t("Sign up")}</NavLink>}
        <span className="nav-language desktop-only"><LangSwitch /></span>
        <Link
          className={`signin desktop-only${user?.profilePhoto ? " has-profile-photo" : ""}`}
          to={user ? "/profile" : "/signin"}
          aria-label={user ? `${t("Profile")}: ${user.name}` : t("Login")}
        >
          {user
            ? user.profilePhoto
              ? <img className="signin-photo" src={user.profilePhoto} alt="" />
              : user.name.split(" ")[0]
            : t("Login")}
        </Link>
      </nav>
    </div>
  );
}

const badges = {
  AVAILABLE: { label: "Available", tone: "green", icon: "check" },
  PENDING_CONFIRMATION: { label: "Pending Confirmation", tone: "amber", icon: "clock" },
  ACCEPTED: { label: "Available according to website data", tone: "green", icon: "check" },
  NOT_CHECKED: { label: "Availability needs confirmation", tone: "grey", icon: "clock-grey" },
  RENTED: { label: "Rented", tone: "grey", icon: "clock-grey" },
  LIMITED_LISTINGS: { label: "Limited Listings", tone: "amber", icon: "info-amber" },
  COMING_SOON: { label: "Coming Soon", tone: "grey", icon: "clock-grey" },
};

export function Badge({ status }: { status: keyof typeof badges }) {
  const { t } = useLang();
  const { label, tone, icon } = badges[status];
  return (
    <span className={`badge ${tone}`}><i><Icon name={icon} size={20} /></i>{t(label)}</span>
  );
}

export function ListingState({ status, note, checked }: { status: Listing["status"]; note?: boolean; checked?: string | null }) {
  const { t } = useLang();
  const label = status === "AVAILABLE" ? "Available" : status === "RENTED" ? "Rented" : "Confirm with agent";
  const date = checked && !Number.isNaN(Date.parse(checked))
    ? new Date(checked).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : null;
  if (note) return <p className="muted">{t("Ask the agent to confirm availability.")}</p>;
  return (
    <span className="state listing-status">
      <span className={`listing-status-label ${status === "AVAILABLE" ? "available" : ""}`}>{t(label)}</span>
      {status === "AVAILABLE" && <small className="muted">{date ? `${t("Checked")} ${date}` : t("Ask the agent to confirm availability.")}</small>}
    </span>
  );
}

export const typeLabel = { ROOM: "Room", APARTMENT: "Apartment", HOUSE: "House" };
export const money = (n: number) => `${n.toLocaleString("en-US")} MMK`;

// Shows the Figma sample artwork until a listing has real photos.
export function Picture({ src, alt = "", height, offset = -93 }: {
  src?: string; alt?: string; height?: number; offset?: number;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const style = { "--h": height ? `${height}px` : undefined, "--y": `${offset}px` } as CSSProperties;
  return (
    <div className="picture" style={style}>
      {src && src !== failedSrc
        ? <img className="photo" src={src} alt={alt} loading="lazy" onError={() => setFailedSrc(src)} />
        : <img className="art" src="/figma/building.svg" alt="No photo yet" />}
    </div>
  );
}

export function ListingCard({ listing, compact }: { listing: Listing; compact?: boolean }) {
  const { t } = useLang();
  const details = [listing.bedrooms != null && `${listing.bedrooms} ${t("bedrooms")}`, ...listing.facilities.slice(0, 2)].filter(Boolean);
  return (
    <article className="card listing">
      <SaveHome id={listing.id} title={listing.title} compact />
      <Link className="listing-main" to={listingPath(listing.id)}>
        <Picture src={listing.photos[0]?.url} alt={listing.title} height={compact ? 50 : 106} />
        {(listing.isSample || listing.title.startsWith("[DEMO]")) && <span className="sample-label">{t("Sample listing")}</span>}
        <p className="listing-location">{listing.township.name} · {t(typeLabel[listing.propertyType])}</p>
        <h3>{listing.title}</h3>
        <p className="listing-price"><strong>{money(listing.monthlyRent)}</strong><span> / {t("month")}</span></p>
        {details.length > 0 && <p className="listing-facts">{details.join(" · ")}</p>}
        <div className="listing-foot">
          <ListingState status={listing.status} checked={listing.lastCheckedAt} />
          <span className="listing-view">{t("View home")} <span aria-hidden="true">↗</span></span>
        </div>
      </Link>
    </article>
  );
}

export function Row({ to, href, icon, title, sub }: {
  to?: string; href?: string; icon: string; title: string; sub?: string;
}) {
  const body = (
    <>
      <Icon name={icon} />
      <span className="row-text">
        <strong>{title}</strong>
        {sub && <small>{sub}</small>}
      </span>
      {(to || href) && <Icon name="next" />}
    </>
  );
  if (to) return <Link className="row" to={to}>{body}</Link>;
  if (href) return <a className="row" href={href} target="_blank" rel="noreferrer">{body}</a>;
  return <div className="row">{body}</div>;
}

export function Empty({ title, text, action, to, icon = "search" }: {
  title: string; text: string; action: string; to: string; icon?: string;
}) {
  const { t } = useLang();
  return (
    <div className="card empty">
      <span className="empty-icon"><Icon name={icon} /></span>
      <h2>{t(title)}</h2>
      <p className="muted">{text}</p>
      <Link className="btn" to={to}>{t(action)}</Link>
    </div>
  );
}

// Emoji faces as profile pictures; each device draws them in its own style (Memoji-like on Apple).
const faces = { MALE: ["👨🏻", "👨🏽", "🧔🏻"], FEMALE: ["👩🏻", "👩🏽", "👱🏻‍♀️"], ANY: ["🧑🏻", "🧑🏽", "🧑🏼"] };

export function Avatar({ id, gender = "ANY", photo, agent }: { id: number; gender?: keyof typeof faces; photo?: string | null; agent?: boolean }) {
  if (photo) return <img className="avatar" src={photo} alt="" />;
  if (agent) return <img className="avatar agent-avatar" src="/figma/agent-avatar.svg" alt="" />;
  return <span className="avatar emoji" aria-hidden="true">{faces[gender][id % faces[gender].length]}</span>;
}

export function ConfirmDialog({ title, text, confirm, busy, onCancel, onConfirm }: {
  title: string; text: string; confirm: string; busy?: boolean; onCancel: () => void; onConfirm: () => void;
}) {
  const { t } = useLang();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog
      ref={ref}
      className="confirm-dialog"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      onClose={onCancel}
      onClick={(event) => { if (event.target === event.currentTarget) ref.current?.close(); }}
    >
      <h2 id="confirm-title">{t(title)}</h2>
      <p id="confirm-text">{t(text)}</p>
      <div className="dialog-actions">
        <button type="button" className="btn outline" disabled={busy} onClick={() => ref.current?.close()}>{t("Cancel")}</button>
        <button type="button" className="btn" disabled={busy} onClick={onConfirm}>{t(busy ? "Please wait…" : confirm)}</button>
      </div>
    </dialog>
  );
}
