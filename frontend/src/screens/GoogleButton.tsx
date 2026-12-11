// "Continue with Google". Shows nothing unless the server has a Google client ID.
import { useEffect, useRef, useState } from "react";
import { request, useAuth } from "../auth";
import { useLang } from "../i18n";

interface GoogleId {
  initialize(options: { client_id: string; callback: (r: { credential: string }) => void }): void;
  renderButton(el: HTMLElement, options: Record<string, string | number>): void;
}
declare global {
  interface Window { google?: { accounts: { id: GoogleId } } }
}

let script: Promise<void> | undefined;
const loadScript = () =>
  (script ??= new Promise<void>((resolve, reject) => {
    const el = document.createElement("script");
    el.src = "https://accounts.google.com/gsi/client";
    el.onload = () => resolve();
    el.onerror = () => {
      script = undefined;
      el.remove();
      reject(new Error("Couldn’t load Google sign-in."));
    };
    document.head.append(el);
  }));

export function GoogleButton({ onDone, onError }: { onDone: () => void; onError: (message: string) => void }) {
  const { signInWithGoogle } = useAuth();
  const { lang, t } = useLang();
  const [clientId, setClientId] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // Google keeps the first callback it is given, so reach the latest functions through a ref.
  const handlers = useRef({ signInWithGoogle, onDone, onError });
  handlers.current = { signInWithGoogle, onDone, onError };

  useEffect(() => {
    request("/api/auth/google").then((d) => setClientId(d.clientId)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!clientId) return;
    let active = true;
    loadScript().then(() => {
      const google = window.google?.accounts.id;
      if (!active || !google || !box.current) return;
      google.initialize({
        client_id: clientId,
        callback: ({ credential }) => {
          handlers.current.signInWithGoogle(credential)
            .then(() => handlers.current.onDone())
            .catch((e: Error) => handlers.current.onError(e.message));
        },
      });
      box.current.replaceChildren();
      google.renderButton(box.current, {
        theme: "outline", size: "large", shape: "pill", text: "continue_with",
        width: Math.min(box.current.clientWidth, 400), locale: lang,
      });
    }).catch((e: Error) => handlers.current.onError(e.message));
    return () => {
      active = false;
    };
  }, [clientId, lang]);

  if (!clientId) return null;
  return (
    <>
      <p className="or">{t("or")}</p>
      <div className="google-button" ref={box} />
    </>
  );
}
