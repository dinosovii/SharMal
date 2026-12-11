import { GoogleButton } from "./GoogleButton";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { useLang } from "../i18n";
import { Icon, Row, Screen } from "../ui";

export function Profile() {
  const { t } = useLang();
  const { user, signOut } = useAuth();
  return (
    <Screen title="Profile">
      <section className="hero guest-hero">
        <Icon name="user" />
        <h2>{user ? user.name : t("Guest profile")}</h2>
        <p className="muted">{user ? user.email : "Sign in or create an account. You can keep browsing as a guest."}</p>
        {user ? (
          <button className="btn outline" onClick={signOut}>Sign out</button>
        ) : (
          <div className="split">
            <Link className="btn" to="/signin">{t("Sign in")}</Link>
            <Link className="btn outline" to="/signup">{t("Sign up")}</Link>
          </div>
        )}
      </section>
      <div className="card list"><Row to="/language" icon="document" title={t("Language")} sub="English / Burmese" /></div>
      {user && (
        <div className="card list">
          {user.agent
            ? <Row to={`/agents/${user.id}`} icon="user" title="My agent profile" sub={user.agent === "APPROVED" ? "Approved agent" : "Waiting for approval"} />
            : <Row to="/agent-register" icon="user" title="Become an agent" sub="Create your agent profile" />}
        </div>
      )}
      {user?.role === "ADMIN" && (
        <div className="card list"><Row to="/admin" icon="info" title="Admin dashboard" sub="Security and activity logs" /></div>
      )}
      <h2>About and support</h2>
      <div className="card list">
        <Row to="/help" icon="info" title="Help center" sub="Answers and shortcuts" />
        <Row to="/about" icon="info" title="About Shar Mal" sub="Project and coverage" />
        <Row to="/support" icon="phone" title="Contact Shar Mal" sub="Support and listing feedback" />
        <Row to="/privacy" icon="document" title="Privacy policy" sub="Information and privacy" />
      </div>
    </Screen>
  );
}

function TextPage({ title, lead, items }: { title: string; lead: string; items: [string, string][] }) {
  const { t } = useLang();
  return (
    <Screen title={title} back>
      <section className="hero text-hero"><h2>{t(lead)}</h2></section>
      {items.map(([h, p]) => (
        <div className="card" key={h}><h3>{t(h)}</h3><p className="muted">{t(p)}</p></div>
      ))}
    </Screen>
  );
}

export const About = () => (
  <TextPage title="About Shar Mal" lead="Find a rental near campus or work." items={[
    ["Who it’s for", "Students and workers looking for a rental in Yangon."],
    ["Pilot townships", "Kamayut and Hlaing."],
    ["Listing information", "Look for availability and the last-checked date on each listing."],
  ]} />
);

export const Support = () => (
  <TextPage title="Contact Shar Mal" lead="Help with rentals and listings." items={[
    ["General support", "Support contact details have not been provided."],
    ["Listing feedback", "Flag outdated or incomplete information about a rental."],
  ]} />
);

const privacy: [string, string[]][] = [
  ["Information we collect", [
    "Account: your name, email address and password. Passwords are stored only in scrambled (hashed) form.",
    "If you continue with Google, we get your name and email address from Google. We never see your Google password.",
    "Agent profile: your phone number, the area you cover, your description and your photo if you add one.",
    "Roommate post: your gender, occupation, township, budget, interests, hobbies, description and phone number.",
    "Security records: sign-ups, sign-in attempts and errors, with the email address and IP address involved.",
    "Listing reports: what you tell us about a listing, with your IP address to limit spam.",
  ]],
  ["How we use it", [
    "To run your account, show your posts and profile, and approve agents.",
    "To protect accounts, for example by blocking repeated wrong passwords.",
    "We don’t sell your information or show advertising.",
  ]],
  ["Who can see it", [
    "Anyone: your agent profile with its phone number once approved.",
    "Signed-in users only: roommate profiles, including names, gender and phone numbers.",
    "Shar Mal admins: agent applications and security records.",
  ]],
  ["Services we rely on", [
    "Vercel hosts the website and Neon hosts the database, in Singapore or other countries outside Myanmar.",
    "Near my uni or work: the place you choose, or your location if you allow it, stays on your device and is not sent to Shar Mal.",
    "Fonts load from Google Fonts and maps from OpenFreeMap (using OpenStreetMap data). Map links you open go to Google. Each has its own privacy policy.",
  ]],
  ["Stored on your device", [
    "Your language choice and, when you sign in, a sign-in key. We don’t use advertising or tracking cookies.",
  ]],
  ["How long we keep it", [
    "Sign-in sessions end after 30 days. Security records older than 30 days are cleared periodically.",
    "Accounts and profiles are kept until they are removed.",
  ]],
  ["Your choices", [
    "You can browse without an account, and edit or delete your roommate post at any time.",
    "To have your account or agent profile deleted, contact the Shar Mal team.",
  ]],
];

export const Privacy = () => (
  <Screen title="Privacy policy" back>
    <section className="policy card">
      <h2>Your privacy on Shar Mal</h2>
      <p className="muted">What we collect, why, and who can see it. Last updated December 2026.</p>
      {privacy.map(([title, lines]) => (
        <div key={title}>
          <h3>{title}</h3>
          <ul>{lines.map((l) => <li key={l}>{l}</li>)}</ul>
        </div>
      ))}
    </section>
  </Screen>
);

function Input({ label, icon, ...props }: { label: string; icon: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="label">{label}
      <span className="field tinted"><Icon name={icon} /><i className="divider" /><input required {...props} /></span>
    </label>
  );
}

function Auth({ signup, agent }: { signup?: boolean; agent?: boolean }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { signIn, signUp } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (k: string) => String(data.get(k) ?? "");
    if (signup && text("password") !== text("confirm")) return setMessage("Passwords don’t match.");
    setBusy(true);
    setMessage("");
    try {
      if (signup) await signUp(text("name"), text("email"), text("password"), agent ? text("phone").trim() : undefined);
      else await signIn(text("email"), text("password"), data.has("remember"));
      navigate("/", { replace: true });
    } catch (error) {
      setMessage((error as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="screen auth">
      <div className="auth-head">
        <Link className="round" to="/profile" aria-label="Back"><Icon name="back-dark" /></Link>
        <h1>{signup ? t("Let’s get started") : t("Welcome back")}</h1>
        <p className="muted">{t(agent ? "Register as a rental agent." : signup ? "Create your Shar Mal account." : "Sign in to your Shar Mal account.")}</p>
        <span className="auth-art"><img src="/figma/room.webp" alt="" /></span>
      </div>
      <form className="stack auth-form" onSubmit={submit} key={agent ? "agent" : signup ? "up" : "in"}>
        <h2 className="center">{t(agent ? "Agent register" : signup ? "Customer register" : "Sign in with email")}</h2>
        {signup && <Input label={t("Full name")} icon="user" name="name" autoComplete="name" placeholder={t("Enter your name")} />}
        <Input label={t("Email")} icon="mail" name="email" type="email" autoComplete="email" placeholder="you@example.com" />
        {agent && <Input label={t("Phone number")} icon="phone" name="phone" type="tel" autoComplete="tel" pattern="\+?[0-9 \-]{6,20}" placeholder="09 123 456 789" />}
        {agent && <p className="muted">{t("We check every agent before showing them to renters. Your name and phone number will be public once approved.")}</p>}
        {agent && <p className="center"><Link to="/pricing">{t("See agent plans and pricing")}</Link></p>}
        <Input label={t("Password")} icon="lock" name="password" type="password" minLength={signup ? 8 : undefined}
          autoComplete={signup ? "new-password" : "current-password"} placeholder={t(signup ? "Create a password" : "Enter your password")} />
        {signup && <Input label={t("Confirm password")} icon="lock" name="confirm" type="password" autoComplete="new-password" placeholder={t("Re-enter your password")} />}
        {!signup && (
          <div className="options">
            <label><input type="checkbox" name="remember" /> {t("Remember me")}</label>
            <button type="button" onClick={() => setMessage("Password reset isn’t available yet.")}>{t("Forgot password?")}</button>
          </div>
        )}
        <button className="btn" disabled={busy}>{t(busy ? "Please wait…" : signup ? "Create account" : "Sign in")}</button>
        {/* Agents need a phone number, so they register with the form. */}
        {!agent && <GoogleButton onError={setMessage} onDone={() => navigate("/", { replace: true })} />}
        {message && <p className="notice" role="alert">{message}</p>}
        <p className="center">
          <Link to={signup ? "/signin" : "/signup"} onClick={() => setMessage("")}>
            {signup ? <>{t("Already have an account?")} {t("Sign in")}</> : t("New to Shar Mal? Sign up")}
          </Link>
        </p>
        <p className="center"><Link className="guest" to="/">{t("Continue as guest")}</Link></p>
      </form>
    </div>
  );
}

export const SignIn = () => <Auth />;
export const SignUp = () => <Auth signup />;
export const AgentSignUp = () => <Auth signup agent />;
