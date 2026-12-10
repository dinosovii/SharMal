import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Welcome, Language } from "./screens/Onboarding";
import { Home, Explore, Filters, Townships, TownshipListings } from "./screens/Browse";
import { Details, Photos, MapView, Contact } from "./screens/Property";
import { Profile, About, Support, Privacy, SignIn, SignUp } from "./screens/Account";
import { store } from "./i18n";

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // First visit starts at the welcome screen.
  if (pathname === "/" && !store.get("sharmal.onboarded")) {
    return <Navigate to="/welcome" replace />;
  }

  // The key replays the enter animation on every page change.
  return (
    <div className="route-view" key={pathname}>
    <Routes>
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/language" element={<Language />} />
      <Route path="/" element={<Home />} />
      <Route path="/explore" element={<Explore />} />
      <Route path="/filters" element={<Filters />} />
      <Route path="/townships" element={<Townships />} />
      <Route path="/townships/:name" element={<TownshipListings />} />
      <Route path="/listings/:id" element={<Details />} />
      <Route path="/listings/:id/photos" element={<Photos />} />
      <Route path="/listings/:id/map" element={<MapView />} />
      <Route path="/listings/:id/contact" element={<Contact />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/about" element={<About />} />
      <Route path="/support" element={<Support />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/signin" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </div>
  );
}
