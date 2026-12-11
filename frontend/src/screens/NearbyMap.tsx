import { listingPath } from "../paths";
// A map of the person's uni or workplace with the rentals around it. Tapping the map moves the spot.
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import { addStreets } from "./RouteMap";
import type { Point } from "../places";

export interface MapListing { id: number; at: Point; label: string; title: string }

const pin = (kind: "room" | "stop", label: string, [dx, dy]: [number, number] = [0, 0]) =>
  L.divIcon({ className: "", html: `<span class="map-pin ${kind}">${label}</span>`, iconSize: [0, 0], iconAnchor: [-dx, -dy] });

// Places to try, nearest first, when a tag would cover another one.
const offsets: [number, number][] = [[0, 0], [0, -32], [0, 32], [-60, 0], [60, 0], [-60, -32], [60, -32], [-60, 32], [60, 32], [0, -64], [0, 64], [-120, 0], [120, 0]];

// Moves tags apart on screen. Redone after every zoom, because the gaps between places change.
function spread(map: L.Map, tags: { marker: L.Marker; label: string }[], taken: { x: number; y: number; w: number }[]) {
  const boxes = [...taken];
  for (const { marker, label } of tags) {
    const at = map.latLngToLayerPoint(marker.getLatLng());
    const w = label.length * 8 + 28;
    const free = offsets.find(([dx, dy]) =>
      boxes.every((b) => Math.abs(at.x + dx - b.x) >= (w + b.w) / 2 || Math.abs(at.y + dy - b.y) >= 30)) ?? [0, 0];
    boxes.push({ x: at.x + free[0], y: at.y + free[1], w });
    marker.setIcon(pin("room", label, free));
  }
}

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
    const m = map.current!;
    const group = pins.current!;
    group.clearLayers();
    const tags = listings.map((l) => ({
      label: l.label,
      marker: L.marker(l.at, { icon: pin("room", l.label), alt: l.title }).on("click", () => navigate(listingPath(l.id))).addTo(group),
    }));
    if (place) L.marker(place, { icon: pin("stop", placeLabel), alt: placeLabel, zIndexOffset: 1000 }).addTo(group);

    const arrange = () => spread(m, tags, place ? [{ ...m.latLngToLayerPoint(place), w: placeLabel.length * 8 + 28 }] : []);
    m.on("zoomend", arrange);
    // Show the spot with the closest few places, or every place before a spot is chosen.
    const show = place ? [place, ...listings.slice(0, 3).map((l) => l.at)] : listings.map((l) => l.at);
    if (show.length) m.fitBounds(L.latLngBounds(show), { padding: [60, 60], maxZoom: 16, animate: false });
    arrange();
    return () => {
      m.off("zoomend", arrange);
    };
  }, [place, placeLabel, listings, navigate]);

  return <div className="real-map" ref={el} role="region" aria-label="Map of rentals near you" />;
}
