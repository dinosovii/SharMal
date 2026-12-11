// Checks the ID token Google's sign-in button gives the browser.
export const googleClientId = () => process.env.GOOGLE_CLIENT_ID || null;

export async function verifyGoogleToken(credential: string) {
  const clientId = googleClientId();
  if (!clientId) return null;
  // Google verifies the signature and expiry; we check the token was issued for this site.
  const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, {
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;
  const claims = (await response.json()) as Record<string, string>;
  if (claims.aud !== clientId) return null;
  if (!["accounts.google.com", "https://accounts.google.com"].includes(claims.iss)) return null;
  if (claims.email_verified !== "true" || !claims.email) return null;
  if (!(Number(claims.exp) * 1000 > Date.now())) return null;
  const email = claims.email.trim().toLowerCase();
  return { email, name: (claims.name || email.split("@")[0]).slice(0, 60) };
}
