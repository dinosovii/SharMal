// Note under the demo listing photos, so nobody takes them for the real place.
export function PhotoCredit({ url }: { url?: string }) {
  if (!url?.startsWith("/demo/")) return null;
  return <p className="credit">Sample image, not the actual rental.</p>;
}
