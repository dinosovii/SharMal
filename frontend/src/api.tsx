import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Status = "AVAILABLE" | "RENTED" | "PENDING_CONFIRMATION";
export type PropertyType = "ROOM" | "APARTMENT" | "HOUSE";
export type Coverage = "AVAILABLE" | "LIMITED_LISTINGS" | "COMING_SOON";

export interface Township { id: number; name: string; coverage: Coverage }

export interface Listing {
  id: number;
  title: string;
  description?: string | null;
  township: Township;
  ward: string;
  address?: string | null;
  propertyType: PropertyType;
  monthlyRent: number;
  deposit?: number | null;
  additionalFees?: string | null;
  bedrooms?: number | null;
  facilities: string[];
  rentalConditions?: string | null;
  contactPhone?: string | null;
  googleMapsUrl?: string | null;
  nearestBusStop?: string | null;
  status: Status;
  lastCheckedAt?: string | null;
  photos: { id: number; url: string }[];
}

// Shown only when the backend can't be reached.
const kamayut: Township = { id: 1, name: "Kamayut", coverage: "AVAILABLE" };
const hlaing: Township = { id: 2, name: "Hlaing", coverage: "AVAILABLE" };
const sample = (
  id: number, title: string, township: Township, propertyType: PropertyType,
  monthlyRent: number, status: Status
): Listing => ({ id, title, township, propertyType, monthlyRent, status, ward: "Ward 1", facilities: [], photos: [] });

const sampleTownships = [hlaing, kamayut];
const sampleListings = [
  sample(1, "Apartment near Hledan", kamayut, "APARTMENT", 250000, "AVAILABLE"),
  sample(2, "Room near campus", kamayut, "ROOM", 150000, "PENDING_CONFIRMATION"),
  sample(3, "Studio near Insein Road", hlaing, "APARTMENT", 250000, "AVAILABLE"),
  sample(4, "Room in Hlaing", hlaing, "ROOM", 150000, "PENDING_CONFIRMATION"),
];

interface Data { listings: Listing[]; townships: Township[]; loading: boolean; offline: boolean }
const DataContext = createContext<Data>({ listings: [], townships: [], loading: true, offline: false });
export const useData = () => useContext(DataContext);

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return (await res.json()).data as T;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>({ listings: [], townships: [], loading: true, offline: false });

  useEffect(() => {
    Promise.all([get<Listing[]>("/listings"), get<Township[]>("/townships")])
      .then(([listings, townships]) => setData({ listings, townships, loading: false, offline: false }))
      .catch(() => setData({ listings: sampleListings, townships: sampleTownships, loading: false, offline: true }));
  }, []);

  return <DataContext.Provider value={data}>{children}</DataContext.Provider>;
}
