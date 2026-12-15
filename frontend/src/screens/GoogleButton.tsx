import { useEffect, useRef, useState } from "react";
import { request } from "../auth";
import { useLang } from "../i18n";

type GoogleButtonText = "continue_with" | "signup_with";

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

let initializedFor = "";
let onCredential: (credential: string) => void = () => {};

export function GoogleButton({
  onCredential: authenticate,
  onDone,
  onError,
  showSeparator = true,
  buttonText = "continue_with",
}: {
  onCredential: (credential: string) => Promise<void>;
  onDone: () => void;
  onError: (message: string) => void;
  showSeparator?: boolean;
  buttonText?: GoogleButtonText;
}) {
  const { lang, t } = useLang();
  const [clientId, setClientId] = useState<string | null>(null);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [buttonReady, setButtonReady] = useState(false);
  const [working, setWorking] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const workingRef = useRef(false);
  const handlers = useRef({ authenticate, onDone, onError });
  handlers.current = { authenticate, onDone, onError };

  useEffect(() => {
    let active = true;
    request("/api/auth/google")
      .then((data) => {
        if (!active) return;
        if (typeof data.clientId !== "string" || !data.clientId) {
          handlers.current.onError("Google sign-in is not configured.");
          return;
        }
        setClientId(data.clientId);
      })
      .catch((error: Error) => {
        if (active) handlers.current.onError(error.message);
      })
      .finally(() => {
        if (active) setConfigLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!configLoaded || !clientId) return;
    let active = true;
    setButtonReady(false);
    loadScript().then(() => {
      const google = window.google?.accounts.id;
      if (!active || !box.current) return;
      if (!google) throw new Error("Couldn’t load Google sign-in.");
      onCredential = (credential) => {
        if (workingRef.current) return;
        workingRef.current = true;
        setWorking(true);
        handlers.current.authenticate(credential)
          .then(() => handlers.current.onDone())
          .catch((error: Error) => handlers.current.onError(error.message))
          .finally(() => {
            workingRef.current = false;
            setWorking(false);
          });
      };
      if (initializedFor !== clientId) {
        initializedFor = clientId;
        google.initialize({ client_id: clientId, callback: ({ credential }) => onCredential(credential) });
      }
      box.current.replaceChildren();
      google.renderButton(box.current, {
        theme: "outline",
        size: "large",
        shape: "pill",
        text: buttonText,
        width: Math.min(box.current.clientWidth, 400),
        locale: lang,
      });
      setButtonReady(true);
    }).catch((error: Error) => {
      if (active) {
        setButtonReady(true);
        handlers.current.onError(error.message);
      }
    });
    return () => {
      active = false;
    };
  }, [clientId, configLoaded, lang, buttonText]);

  if (configLoaded && !clientId) return null;
  const loading = !configLoaded || Boolean(clientId && !buttonReady);
  return (
    <>
      {showSeparator && <p className="or">{t("or")}</p>}
      <div className="google-button" aria-busy={loading || working}>
        {loading && <span className="google-button-loading">{t("Loading Google sign-in…")}</span>}
        <div ref={box} />
      </div>
      {working && <p className="center muted" role="status">{t("Signing in with Google…")}</p>}
    </>
  );
}
