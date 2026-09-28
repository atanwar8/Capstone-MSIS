/*
 * The first screen while the workspace loads, and the error screen when the
 * Ripple service cannot be reached (Stage 3). Built from the existing card and
 * button primitives and the app's own classes, so it reads as the same
 * product; the synthetic-data marker is shown here too, as on every screen.
 */
import React, { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { Loader2, RotateCcw, Waves } from "lucide-react";
import { LIVE_MODE, boot } from "./live";

export function Boot({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"loading" | "ready" | "error">(LIVE_MODE ? "loading" : "ready"),
    [error, setError] = useState("");
  const start = () => {
    setState("loading");
    boot()
      .then(() => setState("ready"))
      .catch((e) => {
        setError(e?.message || "The workspace could not be loaded.");
        setState("error");
      });
  };
  useEffect(() => {
    if (LIVE_MODE) start();
  }, []);
  if (state === "ready") return <>{children}</>;
  return (
    <div className="boot-screen">
      <Card className="boot-card">
        <div className="brand">
          <div className="brand-mark">
            <Waves size={25} />
          </div>
          <span>
            Ripple<small>Synthetic demo data</small>
          </span>
        </div>
        {state === "loading" ? (
          <p className="boot-line">
            <Loader2 className="spin" size={16} />
            Loading the workspace…
          </p>
        ) : (
          <>
            <p className="boot-line">{error}</p>
            <Button onClick={start}>
              <RotateCcw />
              Retry
            </Button>
          </>
        )}
      </Card>
      <Toaster />
    </div>
  );
}
