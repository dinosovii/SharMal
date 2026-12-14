import { OAuth2Client } from "google-auth-library";

const client = new OAuth2Client();

export type GoogleProfile = { sub: string; email: string; name: string };

export class GoogleVerificationUnavailableError extends Error {}

export const googleClientId = () => process.env.GOOGLE_CLIENT_ID || null;

export async function verifyGoogleToken(credential: string): Promise<GoogleProfile | null> {
  const clientId = googleClientId();
  if (!clientId || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(credential)) return null;

  let ticket;
  try {
    ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Failed to retrieve verification certificates:")) {
      throw new GoogleVerificationUnavailableError("Google token verification is temporarily unavailable.");
    }
    return null;
  }

  const claims = ticket.getPayload();
  if (
    !claims ||
    claims.aud !== clientId ||
    !["accounts.google.com", "https://accounts.google.com"].includes(claims.iss) ||
    claims.email_verified !== true ||
    !claims.sub ||
    !claims.email
  ) return null;

  const email = claims.email.trim().toLowerCase();
  if (!email) return null;
  return { sub: claims.sub, email, name: (claims.name || email.split("@")[0]).slice(0, 60) };
}
