// Help center: searchable answers, grouped by topic, with shortcuts to each service.
import { useState } from "react";
import { Link } from "react-router-dom";
import { Icon, Screen } from "../ui";

const topics = ["All topics", "Housing", "Roommates", "Accounts", "Agents"];

export const faqs: [string, string, string][] = [
  ["Housing", "How do I find a home that fits my needs?", "Open Explore housing, then use Filters to choose a township, monthly budget and property type."],
  ["Housing", "Where can I see rent, deposit and other details?", "Press View on any listing. Details that the listing doesn’t include show as “Not provided”."],
  ["Housing", "How do I compare places?", "Open Compare rooms and pick two or three places. You’ll see them side by side with pros and cons."],
  ["Housing", "What does “Available according to website data” mean?", "The website currently reports this listing as available. This is not a guarantee of current availability or a property inspection, so confirm with the agent and visit before you pay anything."],
  ["Housing", "How do I contact the agent?", "Open a listing and press View contact details. If there’s a phone number, you can call or send a message."],
  ["Roommates", "How do I find a roommate?", "Sign in, then open Find a roommate and filter by gender, occupation, township and budget."],
  ["Roommates", "How do I post my own request?", "Sign in, then press Post my request. You can edit or delete your post at any time."],
  ["Roommates", "Who can see my phone number?", "Only people who are signed in can see your post, including your name and phone number."],
  ["Accounts", "Do I need an account?", "Not to browse homes. You need an account to see roommate profiles or post your own."],
  ["Accounts", "I forgot my password. What can I do?", "Password reset isn’t available yet."],
  ["Agents", "How do I register as an agent?", "Choose Agent register and enter your details and phone number."],
  ["Agents", "When will I appear as an approved agent?", "After an admin checks and approves your account."],
];

const services = [
  { to: "/explore", icon: "search", title: "Housing", text: "Browse homes and see details" },
  { to: "/compare", icon: "document", title: "Compare rooms", text: "Put places side by side" },
  { to: "/roommates", icon: "user", title: "Roommates", text: "Find someone to share with" },
  { to: "/townships", icon: "pin", title: "Townships", text: "Browse by area" },
];

export function Help() {
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState(topics[0]);
  const found = faqs.filter(([tp, question, answer]) =>
    (topic === topics[0] || tp === topic) && `${question} ${answer}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <Screen title="Help center" back>
      <section className="help-hero">
        <span className="tag">Here to help</span>
        <h2>How can we help?</h2>
        <p className="muted">Quick answers about finding a home, roommates and your account.</p>
        <label className="field">
          <Icon name="search" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for an answer…" aria-label="Search help topics" />
        </label>
      </section>

      <div className="chips">
        {topics.map((tp) => (
          <button key={tp} className={tp === topic ? "btn" : "btn outline"} aria-pressed={tp === topic} onClick={() => setTopic(tp)}>{tp}</button>
        ))}
      </div>

      <div className="faqs">
        {found.map(([, question, answer]) => (
          <details className="card" key={question}>
            <summary>{question}</summary>
            <p className="muted">{answer}</p>
          </details>
        ))}
        {!found.length && <p className="muted center" role="status">No answers match. Try another word.</p>}
      </div>

      <div className="section-head">
        <h2>Go to a service</h2>
        <p className="muted">Open the page you need when you’re ready.</p>
      </div>
      <div className="help-services">
        {services.map((s) => (
          <Link className="card" key={s.to} to={s.to}>
            <Icon name={s.icon} />
            <h3>{s.title}</h3>
            <p className="muted">{s.text}</p>
          </Link>
        ))}
      </div>
    </Screen>
  );
}
