/*
 * Gateway.tsx — the app's front door: sign-in, then the view for the role.
 *
 *   #/            sign-in page
 *   #/program     program manager: the existing Ripple workspace (App.tsx)
 *   #/team        team manager: their department only (TeamView.tsx)
 *   #/leadership  leadership: budgets, dates, timeline (LeadershipView.tsx)
 *
 * A route for a role the session does not hold opens the sign-in page with
 * that role chosen, so each of the three links is also a preview link.
 * `?lab` keeps opening the design lab inside the program manager workspace,
 * exactly as before.
 */
import React, { Suspense, lazy, useEffect, useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import App from "../App";
import Login from "./Login";
import { Session, clearSession, readSession, routeRole, writeSession } from "./session";
import "./roles.css";

const TeamView = lazy(() => import("./TeamView"));
const LeadershipView = lazy(() => import("./LeadershipView"));

export default function Gateway() {
  const [session, setSession] = useState<Session | null>(readSession),
    [route, setRoute] = useState(routeRole());
  useEffect(() => {
    const fn = () => setRoute(routeRole());
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  // A signed-in person who opens the bare address lands on their own view.
  useEffect(() => {
    if (session && !route) window.location.hash = "#/" + session.role;
  }, [session, route]);

  if (new URLSearchParams(window.location.search).has("lab")) return <App />;

  /*
   * The route is set here directly as well as in the address bar. Choosing a
   * role on the sign-in page rewrites the address with replaceState (no
   * history entry, and no hashchange event), so by the time the person signs
   * in the hash may already read "#/team": assigning the same hash fires no
   * event, and without this setRoute the page stayed on the sign-in form
   * with the session saved behind it.
   */
  const signOut = () => {
    clearSession();
    setSession(null);
    setRoute(null);
    window.location.hash = "#/";
  };
  const signIn = (s: Session) => {
    writeSession(s);
    setSession(s);
    setRoute(s.role);
    window.location.hash = "#/" + s.role;
    window.scrollTo(0, 0);
  };

  if (!session || (route && route !== session.role))
    return (
      <>
        <Login
          key={route || "login"}
          initialRole={route || session?.role || "program"}
          signedInAs={session}
          onSignIn={signIn}
        />
        <Toaster theme="dark" position="bottom-right" richColors closeButton />
      </>
    );

  return (
    <Suspense fallback={<div className="rv-loading">Loading your view…</div>}>
      {session.role === "program" ? (
        <App key={session.userId} personaId={session.userId} onSignOut={signOut} />
      ) : session.role === "team" ? (
        <TeamView session={session} onSignOut={signOut} />
      ) : (
        <LeadershipView session={session} onSignOut={signOut} />
      )}
    </Suspense>
  );
}
