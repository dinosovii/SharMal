import { isLocalDemoMode } from "./local-demo.service";

export class EmailDeliveryError extends Error {}

export function passwordResetUrl(token: string) {
  const configuredUrl = process.env.FRONTEND_URL?.trim();
  const baseUrl = configuredUrl || (isLocalDemoMode() ? "http://127.0.0.1:5173" : "");
  if (!baseUrl) throw new EmailDeliveryError("FRONTEND_URL is not configured");

  let url: URL;
  try {
    url = new URL("/reset-password", baseUrl);
  } catch {
    throw new EmailDeliveryError("FRONTEND_URL is invalid");
  }
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new EmailDeliveryError("Password reset requires an HTTPS frontend URL");
  }
  url.searchParams.set("token", token);
  return url.toString();
}

export async function sendPasswordResetEmail(to: string, token: string) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  const url = passwordResetUrl(token);

  if (isLocalDemoMode() && (!apiKey || !from)) {
    console.info("Local password-reset link (demo mode):", url);
    return;
  }
  if (!apiKey || !from) {
    throw new EmailDeliveryError("RESEND_API_KEY and RESEND_FROM_EMAIL must be configured");
  }

  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        from,
        to: [to],
        subject: "Reset your Shar Mal password",
        text: `Use this link to reset your Shar Mal password:\n${url}\n\nThis link expires in 30 minutes. If you did not request a reset, you can ignore this email.`,
        html: `<p>Use this link to reset your Shar Mal password:</p><p><a href="${url}">Reset password</a></p><p>This link expires in 30 minutes. If you did not request a reset, you can ignore this email.</p>`,
      }),
    });
  } catch {
    throw new EmailDeliveryError("Could not reach Resend");
  }

  if (!response.ok) {
    throw new EmailDeliveryError(`Resend returned HTTP ${response.status}`);
  }
}
