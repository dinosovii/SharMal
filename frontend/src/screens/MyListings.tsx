// Approved agents add rentals with photos, mark them rented, or remove them.
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useData } from "../api";
import { request, useAuth } from "../auth";
import { listingPath } from "../paths";
import { shrinkImage } from "../photos";
import { Empty, Screen, money } from "../ui";

interface Mine { id: number; title: string; monthlyRent: number; status: string }

const facilities = ["Water", "Bathroom", "Air conditioner", "Wi-Fi", "Parking", "Lift", "Kitchen", "Furniture"];
const MAX_PHOTOS = 4;

export const canPostRentals = (user: { role: string; agent: string | null } | null) =>
  user?.role === "ADMIN" || user?.agent === "APPROVED";

export function MyListings() {
  const { user, checking } = useAuth();
  if (checking) return <Screen title="My rentals" back><p className="muted center" role="status">Loading…</p></Screen>;
  if (!canPostRentals(user)) {
    return (
      <Screen title="My rentals" back>
        <Empty icon="user" title="For approved agents"
          text={user?.agent ? "Your agent profile is waiting for approval." : user ? "Become an agent to add your rentals." : "Sign in with your agent account to add rentals."}
          action={user ? "My agent profile" : "Sign in"} to={user ? "/agent-register" : "/signin"} />
      </Screen>
    );
  }
  return <Manage />;
}

function Manage() {
  const { townships } = useData();
  const [mine, setMine] = useState<Mine[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    request("/api/my/listings").then(setMine).catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const addPhotos = async (files: FileList | null) => {
    try {
      const picked = [...(files ?? [])].slice(0, MAX_PHOTOS - photos.length);
      const small = await Promise.all(picked.map((f) => shrinkImage(f, 1000)));
      setPhotos((now) => [...now, ...small].slice(0, MAX_PHOTOS));
      setError("");
    } catch {
      setError("Couldn’t read that picture. Try a JPG or PNG photo.");
    }
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!photos.length) return setError("Add at least one photo.");
    const data = new FormData(e.currentTarget);
    const text = (k: string) => String(data.get(k) ?? "").trim();
    const number = (k: string) => (text(k) ? Number(text(k)) : null);
    setBusy(true);
    setError("");
    try {
      const { id } = await request("/api/my/listings", {
        title: text("title"), townshipId: text("townshipId"), ward: text("ward"), propertyType: text("propertyType"),
        monthlyRent: text("monthlyRent"), deposit: number("deposit"), bedrooms: number("bedrooms"),
        facilities: data.getAll("facilities"), description: text("description"), rentalConditions: text("rentalConditions"),
        nearestBusStop: text("nearestBusStop"), contactPhone: text("contactPhone"), photos,
      });
      window.location.assign(listingPath(id)); // reload so the new rental is in every list
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const change = async (url: string, body?: object, method?: string) => {
    try {
      await request(url, body, method);
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Screen title="My rentals" back>
      {mine.length > 0 && (
        <div className="stack">
          {mine.map((l) => (
            <div className="card my-rental" key={l.id}>
              <div>
                <Link to={listingPath(l.id)}><strong>{l.title}</strong></Link>
                <p className="muted">{money(l.monthlyRent)} / month{l.status === "RENTED" && " · Rented"}</p>
              </div>
              <button type="button" className="btn outline small" onClick={() => change(`/api/my/listings/${l.id}/rented`, { rented: l.status !== "RENTED" })}>
                {l.status === "RENTED" ? "Open again" : "Mark rented"}
              </button>
              <button type="button" className="btn outline small" onClick={() => { if (window.confirm(`Remove “${l.title}”? This can’t be undone.`)) change(`/api/my/listings/${l.id}`, undefined, "DELETE"); }}>
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      <h2>Add a rental</h2>
      <form className="card roommate-form" onSubmit={submit}>
        <div className="label">Photos (up to {MAX_PHOTOS})
          <div className="rental-photos">
            {photos.map((p, i) => (
              <span key={i}>
                <img src={p} alt={`Photo ${i + 1}`} />
                <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setPhotos(photos.filter((_, n) => n !== i))}>✕</button>
              </span>
            ))}
            {photos.length < MAX_PHOTOS && (
              <label className="add-photo">+ Add photo
                <input type="file" accept="image/*" multiple className="visually-hidden" onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
              </label>
            )}
          </div>
        </div>
        <label className="label">Title
          <span className="field"><input name="title" required minLength={3} maxLength={80} placeholder="Bright room near Hledan" /></span>
        </label>
        <label className="label">Type
          <span className="field"><select name="propertyType" required defaultValue="ROOM"><option value="ROOM">Room</option><option value="APARTMENT">Apartment</option><option value="HOUSE">House</option></select></span>
        </label>
        <label className="label">Township
          <span className="field"><select name="townshipId" required defaultValue=""><option value="" disabled>Choose one</option>{townships.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></span>
        </label>
        <label className="label">Ward or street
          <span className="field"><input name="ward" required maxLength={60} placeholder="Ward 5" /></span>
        </label>
        <label className="label">Rent per month (MMK)
          <span className="field"><input name="monthlyRent" type="number" inputMode="numeric" required min={1} max={100000000} placeholder="250000" /></span>
        </label>
        <label className="label">Deposit (MMK, optional)
          <span className="field"><input name="deposit" type="number" inputMode="numeric" min={0} max={1000000000} /></span>
        </label>
        <label className="label">Bedrooms (optional)
          <span className="field"><input name="bedrooms" type="number" inputMode="numeric" min={0} max={20} /></span>
        </label>
        <fieldset className="facility-pick">
          <legend>Facilities</legend>
          {facilities.map((f) => <label key={f}><input type="checkbox" name="facilities" value={f} /> {f}</label>)}
        </fieldset>
        <label className="label">Nearest bus stop (optional)
          <span className="field"><input name="nearestBusStop" maxLength={80} /></span>
        </label>
        <label className="label">Description (optional)
          <textarea name="description" maxLength={1000} rows={3} />
        </label>
        <label className="label">Rental conditions (optional)
          <textarea name="rentalConditions" maxLength={500} rows={2} placeholder="Six months minimum, no pets" />
        </label>
        <label className="label">Phone number for renters
          <span className="field"><input name="contactPhone" type="tel" inputMode="tel" autoComplete="tel" required pattern="\+?[0-9 \-]{6,20}" placeholder="09 123 456 789" /></span>
        </label>
        <p className="muted">Your rental and phone number are public. It shows as “Not checked yet” until Shar Mal verifies it.</p>
        {error && <p className="notice" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? "Uploading…" : "Publish rental"}</button>
      </form>
    </Screen>
  );
}
