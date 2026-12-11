// Universities and busy work areas in Yangon. Positions © OpenStreetMap contributors (ODbL).
import type { Listing } from "./api";
import { busStop } from "./busStops";

export type Point = [lat: number, lon: number];
export interface Place { name: string; at: Point }

export const universities: Place[] = [
  { name: "University of Yangon", at: [16.83016, 96.13521] },
  { name: "Yangon University of Foreign Languages", at: [16.82456, 96.14156] },
  { name: "Yangon University of Economics (Hlaing)", at: [16.85276, 96.13682] },
  { name: "University of Information Technology", at: [16.85609, 96.13527] },
  { name: "KBTC", at: [16.83655, 96.13091] },
  { name: "American University of Myanmar", at: [16.82174, 96.14116] },
  { name: "Yangon Technological University", at: [16.87613, 96.1168] },
  { name: "University of Medicine 1", at: [16.78097, 96.14675] },
  { name: "University of Medicine 2", at: [16.90328, 96.15641] },
  { name: "Dagon University", at: [16.91143, 96.20898] },
];

export const workAreas: Place[] = [
  { name: "Hledan Center", at: [16.82617, 96.13017] },
  { name: "Junction Square", at: [16.81745, 96.131] },
  { name: "Myanmar Plaza", at: [16.82783, 96.15537] },
  { name: "Junction 8", at: [16.86505, 96.14086] },
  { name: "Junction City (downtown)", at: [16.77894, 96.15427] },
  { name: "Sule Square (downtown)", at: [16.77754, 96.15841] },
];

const townshipCentres: Record<string, Point> = { Kamayut: [16.8265, 96.1325], Hlaing: [16.8495, 96.122] };

// Where a listing is. Without a known position, the middle of its township stands in.
export function listingPoint(l: Listing): { at: Point; rough: boolean } | null {
  const known = busStop(l.nearestBusStop)?.room;
  if (known) return { at: known, rough: false };
  const centre = townshipCentres[l.township.name];
  return centre ? { at: centre, rough: true } : null;
}

// Straight-line distance in kilometres.
export function distance([aLat, aLon]: Point, [bLat, bLon]: Point) {
  const rad = Math.PI / 180;
  const h = Math.sin(((bLat - aLat) * rad) / 2) ** 2 +
    Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(((bLon - aLon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
