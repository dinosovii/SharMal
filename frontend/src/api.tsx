import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { useMatch } from "react-router-dom";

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

// Listing pages skip the full list; call this when something there needs it after all.
const LoadAllContext = createContext(() => {});
export const useLoadAll = () => useContext(LoadAllContext);

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return (await res.json()).data as T;
}

type ListingResult =
  | { status: "loading" | "missing" | "error" }
  | { status: "ready"; listing: Listing; offline: boolean };

export function useListing(id: string | undefined): ListingResult {
  const [result, setResult] = useState<ListingResult>({ status: "loading" });

  useEffect(() => {
    if (!id || !/^\d+$/.test(id) || !Number.isSafeInteger(Number(id))) {
      setResult({ status: "missing" });
      return;
    }
    const controller = new AbortController();
    const load = async () => {
      try {
        const res = await fetch(`/api/listings/${id}`, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(6000)]),
        });
        if (controller.signal.aborted) return;
        if (res.status === 404) {
          setResult({ status: "missing" });
          return;
        }
        if (!res.ok) throw new Error(`Listing request failed (${res.status})`);
        const { data } = await res.json();
        if (controller.signal.aborted) return;
        setResult(data?.id === Number(id)
          ? { status: "ready", listing: data, offline: false }
          : { status: "error" });
      } catch {
        if (controller.signal.aborted) return;
        const listing = sampleListings.find((sample) => sample.id === Number(id));
        setResult(listing ? { status: "ready", listing, offline: true } : { status: "error" });
      }
    };
    void load();
    return () => controller.abort();
  }, [id]);

  return result;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const propertyRoute = Boolean(useMatch("/app/listing/:id/*"));
  const [data, setData] = useState<Data>({ listings: [], townships: [], loading: true, offline: false });

  const [wanted, setWanted] = useState(false);
  const loadAll = useCallback(() => setWanted(true), []);

  useEffect(() => {
    if ((propertyRoute && !wanted) || !data.loading) return;
    let active = true;
    Promise.all([get<Listing[]>("/listings"), get<Township[]>("/townships")])
      .then(([listings, townships]) => { if (active) setData({ listings, townships, loading: false, offline: false }); })
      .catch(() => { if (active) setData({ listings: sampleListings, townships: sampleTownships, loading: false, offline: true }); });
    return () => { active = false; };
  }, [propertyRoute, wanted, data.loading]);

  return (
    <LoadAllContext.Provider value={loadAll}>
      <DataContext.Provider value={data}>{children}</DataContext.Provider>
    </LoadAllContext.Provider>
  );
}
