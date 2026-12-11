// Listing page addresses look like /app/listing/id001.
export const listingPath = (id: number) => `/app/listing/id${String(id).padStart(3, "0")}`;

// "id001" -> "1". Anything else shows "Listing not found".
export const listingId = (code = "") => {
  const match = /^id(\d+)$/.exec(code);
  return match ? String(Number(match[1])) : undefined;
};
