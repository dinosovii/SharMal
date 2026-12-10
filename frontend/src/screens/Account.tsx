import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../i18n";
import { Icon, Row, Screen } from "../ui";

export function Profile() {
  const { t } = useLang();
  return (
    <Screen title="Profile">
      <section className="hero">
        <Icon name="user" />
        <h2>{t("Guest profile")}</h2>
        <p className="muted">Sign in or create an account. You can keep browsing as a guest.</p>
        <div className="split">
          <Link className="btn" to="/signin">{t("Sign in")}</Link>
          <Link className="btn outline" to="/signup">{t("Sign up")}</Link>
        </div>
      </section>
      <div className="card list"><Row to="/language" icon="document" title={t("Language")} sub="English / Burmese" /></div>
      <h2>About and support</h2>
      <div className="card list">
        <Row to="/about" icon="info" title="About Shar Mal" sub="Project and coverage" />
        <Row to="/support" icon="phone" title="Contact Shar Mal" sub="Support and listing feedback" />
        <Row to="/privacy" icon="document" title="Privacy policy" sub="Information and privacy" />
      </div>
    </Screen>
  );
}

function TextPage({ title, lead, items }: { title: string; lead: string; items: [string, string][] }) {
  return (
    <Screen title={title} back>
      <section className="hero"><h2>{lead}</h2></section>
      {items.map(([h, p]) => (
        <div className="card" key={h}><h3>{h}</h3><p className="muted">{p}</p></div>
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

export const Privacy = () => (
  <TextPage title="Privacy policy" lead="Privacy information for Shar Mal users." items={[
    ["Information collected", "Policy text to be supplied."],
    ["How information is used", "Policy text to be supplied."],
    ["Privacy contact", "Contact details have not been provided."],
  ]} />
);

function Input({ label, icon, ...props }: { label: string; icon: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="label">{label}
      <span className="field tinted"><Icon name={icon} /><i className="divider" /><input required {...props} /></span>
    </label>
  );
}

function Auth({ signup }: { signup?: boolean }) {
  const [message, setMessage] = useState("");
  const unavailable = "Accounts aren’t available yet. You can keep browsing as a guest.";

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setMessage(signup && data.get("password") !== data.get("confirm") ? "Passwords don’t match." : unavailable);
  };

  return (
    <div className="screen auth">
      <div className="auth-head">
        <Link className="round" to="/profile" aria-label="Back"><Icon name="back-dark" /></Link>
        <h1>{signup ? <>Let’s get<br />started</> : <>Welcome<br />back</>}</h1>
        <p className="muted">{signup ? "Create your Shar Mal account." : "Sign in to your Shar Mal account."}</p>
        <span className="auth-art"><img src="/figma/room.png" alt="" /></span>
      </div>
      <form className="stack auth-form" onSubmit={submit} key={signup ? "up" : "in"}>
        <h2 className="center">{signup ? "Sign up with email" : "Sign in with email"}</h2>
        {signup && <Input label="Full name" icon="user" name="name" autoComplete="name" placeholder="Enter your name" />}
        <Input label="Email" icon="mail" name="email" type="email" autoComplete="email" placeholder="you@example.com" />
        <Input label="Password" icon="lock" name="password" type="password" minLength={8}
          autoComplete={signup ? "new-password" : "current-password"} placeholder={signup ? "Create a password" : "Enter your password"} />
        {signup && <Input label="Confirm password" icon="lock" name="confirm" type="password" autoComplete="new-password" placeholder="Re-enter your password" />}
        {!signup && (
          <div className="options">
            <label><input type="checkbox" name="remember" /> Remember me</label>
            <button type="button" onClick={() => setMessage(unavailable)}>Forgot password?</button>
          </div>
        )}
        <button className="btn">{signup ? "Create account" : "Sign in"}</button>
        <p className="or">or</p>
        <button type="button" className="btn outline" onClick={() => setMessage(unavailable)}>Continue with Google</button>
        {message && <p className="notice" role="alert">{message}</p>}
        <p className="center">
          <Link to={signup ? "/signin" : "/signup"} onClick={() => setMessage("")}>
            {signup ? "Already have an account? Sign in" : "New to Shar Mal? Sign up"}
          </Link>
        </p>
        <p className="center"><Link className="guest" to="/">Continue as guest</Link></p>
      </form>
    </div>
  );
}

export const SignIn = () => <Auth />;
export const SignUp = () => <Auth signup />;
