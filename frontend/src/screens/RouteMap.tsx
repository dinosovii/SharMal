// A light street map with the room, the bus stop and the walk between them.
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";
import "@maplibre/maplibre-gl-leaflet";
import type { BusRoute } from "../busStops";

const pin = (kind: "room" | "stop", label: string) =>
  L.divIcon({ className: "", html: `<span class="map-pin ${kind}">${label}</span>`, iconSize: [0, 0] });

// The pale street layer, shared with the nearby map. The view must be set before calling this.
export function addStreets(map: L.Map) {
  // OpenFreeMap needs no key. Its pale style gets blue water, green parks and a warm main road.
  const base = L.maplibreGL({ style: "https://tiles.openfreemap.org/styles/positron" }).addTo(map);
  const gl = base.getMaplibreMap();
  gl.once("load", () => {
    const paint: [string, string, string][] = [
      ["background", "background-color", "#eeeeec"],
      ["landuse_residential", "fill-color", "#e9e9e7"],
      ["water", "fill-color", "#a6dcf5"],
      ["waterway", "line-color", "#a6dcf5"],
      ["park", "fill-color", "#cfeabf"],
      ["landcover_wood", "fill-color", "#cfeabf"],
      ["building", "fill-color", "#e2e2df"],
      ["highway_minor", "line-color", "#ffffff"],
      ["highway_major_inner", "line-color", "#fbe38e"],
      ["highway_major_subtle", "line-color", "#fbe38e"],
      ["highway_motorway_inner", "line-color", "#f6d765"],
    ];
    for (const [layer, key, color] of paint) if (gl.getLayer(layer)) gl.setPaintProperty(layer, key, color);
  });
}

export function RouteMap({ route, stopName }: { route: BusRoute; stopName: string }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const map = L.map(el.current!, { scrollWheelZoom: false, maxZoom: 19 });
    // The view has to be set before the street layer is added.
    map.fitBounds(L.latLngBounds([...route.path, route.stop]), { padding: [48, 48], maxZoom: 16 });
    addStreets(map);
    const room = route.path[0];
    const end = route.path[route.path.length - 1];
    // A white edge under the blue line keeps it clear on the pale map.
    L.polyline(route.path, { color: "#fff", weight: 9 }).addTo(map);
    L.polyline(route.path, { color: "#1748b8", weight: 5 }).addTo(map);
    // The short step from the road to the stop itself.
    L.polyline([end, route.stop], { color: "#1748b8", weight: 3, dashArray: "2 7" }).addTo(map);
    L.marker(room, { icon: pin("room", "Room"), alt: "Room location" }).addTo(map);
    L.marker(route.stop, { icon: pin("stop", "Bus stop"), alt: `${stopName} bus stop` }).addTo(map);
    return () => {
      map.remove();
    };
  }, [route, stopName]);

  return <div className="real-map" ref={el} role="region" aria-label={`Walking route from the room to ${stopName} bus stop`} />;
}
