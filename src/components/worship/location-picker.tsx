"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { IconPin } from "@/components/ui/icons";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { CITIES, isValidTimeZone } from "@/lib/worship/locations";
import { setWorship, useWorship, type WorshipLocation } from "@/lib/worship/store";

type GeoStatus = "idle" | "locating" | "denied" | "unavailable" | "unsupported";

/** Location chooser with three routes: device location, a city list, or typed coordinates. */
export function LocationPicker({ startOpen = false }: { startOpen?: boolean }) {
  const { t } = useI18n();
  const w = useWorship();
  const L = t.worship.location;
  const [open, setOpen] = useState(startOpen);
  const [geo, setGeo] = useState<GeoStatus>("idle");
  const [manualError, setManualError] = useState(false);
  const id = useId();
  const deviceTz = useSyncExternalStore(
    () => () => {},
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => "UTC",
  );

  const choose = (loc: WorshipLocation) => {
    setWorship((s) => ({ ...s, location: loc }));
    setOpen(false);
    announce(fmt(L.set, { place: loc.label }), { force: true });
  };

  const useDevice = () => {
    if (!("geolocation" in navigator)) return setGeo("unsupported");
    setGeo("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeo("idle");
        const lat = Math.round(pos.coords.latitude * 100) / 100;
        const lon = Math.round(pos.coords.longitude * 100) / 100;
        choose({ source: "device", label: fmt(L.deviceLabel, { lat, lon }), lat, lon, tz: deviceTz });
      },
      (err) => setGeo(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable"),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    );
  };

  const submitManual = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const lat = Number(f.get("lat"));
    const lon = Number(f.get("lon"));
    const tz = String(f.get("tz") ?? "").trim();
    const ok = f.get("lat") !== "" && f.get("lon") !== "" && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && isValidTimeZone(tz);
    setManualError(!ok);
    if (ok) choose({ source: "manual", label: `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon, tz });
  };

  const geoMessage = geo === "denied" ? L.denied : geo === "unavailable" ? L.unavailable : geo === "unsupported" ? L.unsupported : null;

  if (w.location && !open) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-semibold">
          <IconPin size={20} className="text-accent-ink" />
          {fmt(L.current, { place: w.location.label })}
        </p>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          {L.change}
        </Button>
      </div>
    );
  }

  return (
    <section aria-labelledby={`${id}-t`} className="space-y-5">
      <div>
        <h2 id={`${id}-t`} className="font-display text-2xl font-semibold">
          {L.title}
        </h2>
        {!w.location && <p className="mt-1 text-muted">{L.none}</p>}
      </div>
      <div>
        <Button onClick={useDevice} disabled={geo === "locating"} aria-describedby={`${id}-priv`}>
          <IconPin size={20} />
          {geo === "locating" ? L.locating : L.useDevice}
        </Button>
        {geoMessage && (
          <p role="alert" className="mt-2 font-semibold text-danger">
            {geoMessage}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${id}-city`} className="block font-semibold">
          {L.city}
        </label>
        <select
          id={`${id}-city`}
          defaultValue=""
          onChange={(e) => {
            const c = CITIES.find((x) => x.id === e.target.value);
            if (c) choose({ source: "city", label: `${c.name}, ${c.country}`, lat: c.lat, lon: c.lon, tz: c.tz });
          }}
          className="mt-1 min-h-target w-full max-w-md rounded-xl border-2 border-line-strong bg-card px-3 font-semibold text-fg"
        >
          <option value="" disabled>
            {L.cityPlaceholder}
          </option>
          {CITIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}, {c.country}
            </option>
          ))}
        </select>
      </div>

      <details className="rounded-2xl border border-line p-4">
        <summary className="min-h-target cursor-pointer content-center font-semibold">{L.manual}</summary>
        <form onSubmit={submitManual} noValidate className="mt-3 grid gap-3 sm:grid-cols-3" aria-describedby={manualError ? `${id}-err` : undefined}>
          {(
            [
              ["lat", L.lat, "any", "9.03"],
              ["lon", L.lon, "any", "38.74"],
            ] as const
          ).map(([name, label, step, ph]) => (
            <div key={name}>
              <label htmlFor={`${id}-${name}`} className="block text-sm font-semibold">
                {label}
              </label>
              <input
                id={`${id}-${name}`}
                name={name}
                type="number"
                inputMode="decimal"
                step={step}
                placeholder={ph}
                aria-invalid={manualError || undefined}
                className="mt-1 min-h-target w-full rounded-xl border-2 border-line-strong bg-card px-3 text-fg"
              />
            </div>
          ))}
          <div>
            <label htmlFor={`${id}-tz`} className="block text-sm font-semibold">
              {L.tz}
            </label>
            <input
              id={`${id}-tz`}
              key={deviceTz}
              name="tz"
              defaultValue={deviceTz}
              autoComplete="off"
              spellCheck={false}
              aria-invalid={manualError || undefined}
              className="mt-1 min-h-target w-full rounded-xl border-2 border-line-strong bg-card px-3 text-fg"
            />
          </div>
          {manualError && (
            <p id={`${id}-err`} role="alert" className="font-semibold text-danger sm:col-span-3">
              {L.invalid}
            </p>
          )}
          <div className="sm:col-span-3">
            <Button type="submit" variant="secondary">
              {L.save}
            </Button>
          </div>
        </form>
      </details>
      <p id={`${id}-priv`} className="text-sm text-muted">
        {L.privacy}
      </p>
    </section>
  );
}
