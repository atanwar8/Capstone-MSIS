/*
 * Gateway.tsx — the app's front door: sign-in, then the view for the role.
 *
 *   #/            sign-in page
 *   #/program     program manager: the Ripple workspace (App.tsx)
 *   #/employee    employee: their projects and dependencies (EmployeeView.tsx)
 *   #/team        team manager: their team's people and schedules (TeamManagerView.tsx)
 *
 * 7 Oct 2026: two exclusive views. A route for the role the session does not
 * hold opens the sign-in page with that role chosen, so no role reaches
 * another's view. The leadership view is cut; its old link opens the
 * sign-in page.
 * `?lab` keeps opening the design lab inside the program manager workspace,
 * exactly as before.
 */
import React, { Suspense, lazy, useEffect, useState } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import App from "../App";
import * as M from "../model";
import { loadPrefs, loadWorkspace, savePrefs } from "../api/live";
import Login from "./Login";
import { Session, clearSession, readSession, routeRole, writeSession } from "./session";
import "./roles.css";
import { useTheme } from "../theme";

const EmployeeView = lazy(() => import("./EmployeeView"));
const TeamManagerView = lazy(() => import("./TeamManagerView"));

/*
 * Connected to the Ripple service (main.tsx: Boot loads a workspace before
 * this renders), each person sees the workspace the service builds for them
 * (D06: a team manager's copy carries no cost, budget, rates, buffer or hard
 * stop). Signing in therefore loads the signed-in person's workspace, and
 * saves them as the acting persona (ripple.api.v1) so a reload opens the same
 * one. The demo sign-in chooses who acts, as the persona switcher did; it is
 * not authentication (D11).
 */
const actingId = () => (M as any).LIVE_DATA?.actor?.id || null;

export default function Gateway() {
  const theme = useTheme();
  const [session, setSession] = useState<Session | null>(readSession),
    [route, setRoute] = useState(routeRole()),
    // Connected: whether the loaded workspace is the signed-in person's.
    [loadedFor, setLoadedFor] = useState<string | null>(() => (M.LIVE ? actingId() : null));
  useEffect(() => {
    const fn = () => setRoute(routeRole());
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  // A signed-in person who opens the bare address lands on their own view.
  useEffect(() => {
    if (session && !route) window.location.hash = "#/" + session.role;
  }, [session, route]);
  // Connected: a saved session for someone other than the loaded workspace's
  // person (signed in before the last reload) loads theirs before the view opens.
  useEffect(() => {
    if (!M.LIVE || !session || session.role === "employee" || loadedFor === session.userId) return;
    loadWorkspace(session.userId)
      .then(() => setLoadedFor(session.userId))
      .catch((e) => toast.error(e?.message || "That person's workspace could not be loaded"));
  }, [session, loadedFor]);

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
  const signIn = async (s: Session) => {
    /*
     * Connected: an employee (a team member, RS-…) has no user account in the
     * service, so no per-person workspace is loaded for them; their view reads
     * the workspace already loaded and shows only projects and dependencies.
     * The service does not yet enforce an employee role (D06); hiding budget
     * and cost is done by the view itself.
     */
    if (M.LIVE && s.role !== "employee") {
      try {
        await loadWorkspace(s.userId);
      } catch (e: any) {
        toast.error(e?.message || "That person's workspace could not be loaded");
        return;
      }
      savePrefs({ ...loadPrefs(), personaId: s.userId });
      setLoadedFor(s.userId);
    }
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
        <Toaster theme={theme} position="bottom-right" richColors closeButton />
      </>
    );

  if (M.LIVE && session.role !== "employee" && loadedFor !== session.userId) return <div className="rv-loading">Loading your view…</div>;

  if (session.role === "employee" || session.role === "team")
    return (
      <Suspense fallback={<div className="rv-loading">Loading your view…</div>}>
        {session.role === "employee" ? (
          <EmployeeView key={session.userId} session={session} onSignOut={signOut} onSwitch={signIn} />
        ) : (
          // 2 Dec 2026: a team manager switches to another without signing out (the
          // profile card's picker); the key gives the new manager a fresh page.
          // 4 Dec 2026: the picker reaches every role (kit.tsx PersonSwitcher), and
          // picking someone runs signIn, exactly as the sign-in page does.
          <TeamManagerView key={session.userId} session={session} onSignOut={signOut} onSwitch={signIn} />
        )}
        <Toaster theme={theme} position="bottom-right" richColors closeButton />
      </Suspense>
    );
  return <App key={session.userId} personaId={session.userId} onSignOut={signOut} switcher={{ session, onSwitch: signIn }} />;
}
