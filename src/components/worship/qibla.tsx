"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconCompass } from "@/components/ui/icons";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { compassPoint, distanceToKaabaKm, qiblaBearing } from "@/lib/worship/prayer";
import { useWorship } from "@/lib/worship/store";
import { Compass3D } from "@/components/three/lazy";
import { useIsDark } from "@/lib/prefs/store";
import { use3D } from "@/lib/three/use-3d";
import { LocationPicker } from "./location-picker";

type CompassState = "off" | "waiting" | "live" | "nosensor" | "denied";
type OrientationEventWithCompass = DeviceOrientationEvent & { webkitCompassHeading?: number };
type PermissionAPI = { requestPermission?: () => Promise<"granted" | "denied"> };

/** Signed turn from the current heading to the target, in −180…180 (positive = turn right). */
export function turnAngle(heading: number, target: number): number {
  return ((target - heading + 540) % 360) - 180;
}

export function QiblaView() {
  const { t, lang } = useI18n();
  const Q = t.worship.qibla;
  const w = useWorship();
  const [state, setState] = useState<CompassState>("off");
  const [heading, setHeading] = useState<number | null>(null);
  const cleanup = useRef<(() => void) | null>(null);
  const s3 = use3D();
  const dark = useIsDark();

  useEffect(() => () => cleanup.current?.(), []);

  const start = async () => {
    const DOE = (typeof DeviceOrientationEvent !== "undefined" ? DeviceOrientationEvent : undefined) as unknown as PermissionAPI | undefined;
    if (!DOE) return setState("nosensor");
    if (typeof DOE.requestPermission === "function") {
      try {
        if ((await DOE.requestPermission()) !== "granted") return setState("denied");
      } catch {
        return setState("denied");
      }
    }
    setState("waiting");
    let got = false;
    const onAbs = (e: DeviceOrientationEvent) => {
      if (e.alpha == null) return;
      got = true;
      setState("live");
      setHeading((360 - e.alpha) % 360);
    };
    const onRel = (e: OrientationEventWithCompass) => {
      if (typeof e.webkitCompassHeading !== "number") return;
      got = true;
      setState("live");
      setHeading(e.webkitCompassHeading);
    };
    window.addEventListener("deviceorientationabsolute", onAbs as EventListener);
    window.addEventListener("deviceorientation", onRel as EventListener);
    const timer = setTimeout(() => {
      if (!got) setState("nosensor");
    }, 3000);
    cleanup.current = () => {
      clearTimeout(timer);
      window.removeEventListener("deviceorientationabsolute", onAbs as EventListener);
      window.removeEventListener("deviceorientation", onRel as EventListener);
    };
  };

  if (!w.location) {
    return (
      <Card className="mt-10 p-6 sm:p-8">
        <LocationPicker />
      </Card>
    );
  }

  const bearing = qiblaBearing(w.location.lat, w.location.lon);
  const deg = Math.round(bearing);
  const km = Math.round(distanceToKaabaKm(w.location.lat, w.location.lon));
  const dir = Q.points[compassPoint(bearing)];
  const live = state === "live" && heading != null;
  const turn = live ? turnAngle(heading, bearing) : 0;
  const instruction = !live ? null : Math.abs(turn) <= 5 ? Q.facing : fmt(turn > 0 ? Q.turnRight : Q.turnLeft, { deg: Math.abs(Math.round(turn)) });
  // Screen readers hear a coarser update (15° steps) so the live region doesn't chatter.
  const coarse = !live ? "" : Math.abs(turn) <= 5 ? Q.facing : fmt(turn > 0 ? Q.turnRight : Q.turnLeft, { deg: Math.round(Math.abs(turn) / 15) * 15 || 15 });
  const dialRotation = live ? -heading : 0;

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <Card className="p-6 sm:p-8">
        <LocationPicker />
        <h2 className="mt-8 font-display text-2xl font-semibold">{Q.title}</h2>
        <p className="mt-3 text-xl font-semibold" data-testid="qibla-bearing">
          {fmt(Q.bearing, { deg: formatNumber(deg, lang), dir })}
        </p>
        <p className="mt-1 text-muted">{fmt(Q.distance, { km: formatNumber(km, lang) })}</p>

        <h3 className="mt-8 text-lg font-semibold">{Q.compass}</h3>
        {state === "off" && (
          <>
            <p className="mt-1 text-sm text-muted">{Q.needsPermission}</p>
            <Button className="mt-3" onClick={start}>
              <IconCompass />
              {Q.enable}
            </Button>
          </>
        )}
        {state === "nosensor" && <p className="mt-2 rounded-2xl bg-surface-2 p-4">{Q.noSensor}</p>}
        {state === "denied" && (
          <p role="alert" className="mt-2 font-semibold text-danger">
            {Q.denied}
          </p>
        )}
        {live && (
          <p className="mt-2 text-2xl font-semibold text-brand" aria-hidden="true">
            {instruction}
          </p>
        )}
        <p className="sr-only" aria-live="polite">
          {coarse}
        </p>
        {live && (
          <p className="mt-1 text-muted">{fmt(Q.heading, { deg: formatNumber(Math.round(heading), lang), dir: Q.points[compassPoint(heading)] })}</p>
        )}
        <p className="mt-6 text-sm text-muted">{Q.calibrate}</p>
      </Card>

      <Card className="flex items-center justify-center p-6 sm:p-10">
        <figure className="w-full max-w-sm">
          <div role="img" aria-label={`${Q.dialLabel} ${fmt(Q.bearing, { deg, dir })}`} className="relative" data-mode={s3.ready ? "webgl" : "static"} data-testid="qibla-dial">
          {s3.active && (
            <Compass3D
              bearing={bearing}
              heading={live ? heading : null}
              dark={dark}
              tier={s3.tier}
              reduced={s3.reduced}
              onReady={s3.onReady}
              onFail={s3.onFail}
              className={`absolute -inset-4 transition-opacity duration-500 ${s3.ready ? "opacity-100" : "opacity-0"}`}
            />
          )}
          <svg viewBox="0 0 200 200" aria-hidden="true" className={`w-full drop-shadow-xl ${s3.ready ? "invisible" : ""}`}>
            <defs>
              <radialGradient id="dial" cx="50%" cy="40%" r="65%">
                <stop offset="0%" stopColor="var(--card)" />
                <stop offset="100%" stopColor="var(--surface-2)" />
              </radialGradient>
            </defs>
            <circle cx="100" cy="100" r="96" fill="url(#dial)" stroke="var(--accent)" strokeWidth="1.5" />
            <circle cx="100" cy="100" r="84" fill="none" stroke="var(--border-strong)" strokeWidth="0.75" />
            <g style={{ transform: `rotate(${dialRotation}deg)`, transformOrigin: "100px 100px", transition: "transform 200ms linear" }}>
              {Array.from({ length: 72 }, (_, i) => (
                <line
                  key={i}
                  x1="100"
                  y1="8"
                  x2="100"
                  y2={i % 18 === 0 ? 20 : i % 6 === 0 ? 16 : 12}
                  stroke="var(--fg-muted)"
                  strokeWidth={i % 18 === 0 ? 2 : 0.8}
                  transform={`rotate(${i * 5} 100 100)`}
                />
              ))}
              {(["N", "E", "S", "W"] as const).map((c, i) => (
                <text key={c} x="100" y="36" textAnchor="middle" fontSize="13" fontWeight="700" fill={c === "N" ? "var(--danger)" : "var(--fg)"} transform={`rotate(${i * 90} 100 100)`}>
                  {c}
                </text>
              ))}
              <g transform={`rotate(${bearing} 100 100)`}>
                <path d="M100 22 L108 100 L100 92 L92 100 Z" fill="var(--accent)" stroke="var(--accent-ink)" strokeWidth="0.8" />
                <rect x="93" y="12" width="14" height="14" rx="2" fill="var(--fg)" stroke="var(--accent)" strokeWidth="1.5" />
              </g>
            </g>
            <circle cx="100" cy="100" r="5" fill="var(--brand)" />
            {live && <path d="M100 2 l5 8 h-10z" fill="var(--brand)" />}
          </svg>
          </div>
          <figcaption className="mt-3 text-center text-sm text-muted">{Q.dialLabel}</figcaption>
        </figure>
      </Card>
    </div>
  );
}
