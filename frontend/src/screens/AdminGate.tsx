// The dashboard code is only downloaded once an admin is signed in. The server still checks every request.
import { lazy, Suspense } from "react";
import { useAuth } from "../auth";
import { Empty, Screen } from "../ui";

const Admin = lazy(() => import("./Admin").then((m) => ({ default: m.Admin })));

export function AdminGate() {
  const { user } = useAuth();
  if (user?.role !== "ADMIN") {
    return (
      <Screen title="Admin" back>
        <Empty icon="user" title="Admins only" text="Sign in with an admin account to see this page." action="Sign in" to="/signin" />
      </Screen>
    );
  }
  return (
    <Suspense fallback={<Screen title="Admin" back><p className="muted center" role="status">Loading…</p></Screen>}>
      <Admin />
    </Suspense>
  );
}
