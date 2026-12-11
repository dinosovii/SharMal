// A map of the person's uni or workplace with the rentals around it. Tapping the map moves the spot.
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import { addStreets } from "./RouteMap";
import type { Point } from "../places";

export interface MapListing { id: number; at: Point; label: string; title: string }

const pin = (kind: "room" | "stop", label: string) =>
  L.divIcon({ className: "", html: `<span class="map-pin ${kind}">${label}</span>`, iconSize: [0, 0] });

export function NearbyMap({ place, placeLabel, listings, onPick }: {
  place: Point | null; placeLabel: string; listings: MapListing[]; onPick: (at: Point) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const pins = useRef<L.LayerGroup>(null);
  const pick = useRef(onPick);
  pick.current = onPick;
  const navigate = useNavigate();

  useEffect(() => {
    const m = L.map(el.current!, { scrollWheelZoom: false, maxZoom: 19 }).setView([16.838, 96.13], 13);
    addStreets(m);
    pins.current = L.layerGroup().addTo(m);
    m.on("click", (e) => pick.current([e.latlng.lat, e.latlng.lng]));
    map.current = m;
    return () => {
      m.remove();
    };
  }, []);

  useEffect(() => {
    const group = pins.current!;
    group.clearLayers();
    for (const l of listings) {
      L.marker(l.at, { icon: pin("room", l.label), alt: l.title }).on("click", () => navigate(`/listings/${l.id}`)).addTo(group);
    }
    if (place) {
      L.marker(place, { icon: pin("stop", placeLabel), alt: placeLabel, zIndexOffset: 1000 }).addTo(group);
      // Show the spot together with the closest few places.
      map.current!.fitBounds(L.latLngBounds([place, ...listings.slice(0, 3).map((l) => l.at)]), { padding: [60, 60], maxZoom: 16 });
    }
  }, [place, placeLabel, listings, navigate]);

  return <div className="real-map" ref={el} role="region" aria-label="Map of rentals near you" />;
}
