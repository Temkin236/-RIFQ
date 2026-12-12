"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { dayOf, isDay } from "@/lib/garden/days";
import { addEvents, isValidGoal, makeEvent, type ActivityEvent, type Goal, type Kind, type Pause, type Unlocked } from "@/lib/garden/engine";
import { checkUnlocks, gardenStore, type GardenState } from "@/lib/garden/store";

/**
 * Garden sync. Events go through the record_activity() database function, which validates
 * them and awards achievements from the stored history; clients never send counts. Notes stay
 * on the device. A failed sync never removes anything from the device.
 */

interface RemoteEvent {
  event_key: string;
  kind: Kind;
  ref: string;
  local_day: string;
  created_at: string;
}

export function mergeRemoteGarden(
  local: GardenState,
  remote: {
    events: RemoteEvent[];
    achievements: { achievement_id: string; unlocked_at: string; unlocked_day: string }[];
    goals: { id: string; kind: Goal["kind"]; target: number; period: Goal["period"]; paused: boolean; created_at: string }[];
    pauses: { from_day: string; to_day: string | null }[];
  },
): GardenState {
  const incoming = remote.events
    .map((r) => makeEvent(r.kind, r.ref, r.local_day, Date.parse(r.created_at) || 0))
    .filter((e) => remote.events.some((r) => r.event_key === e.id));
  const events = addEvents(local.events, incoming);
  const synced = new Set([...local.synced, ...incoming.map((e) => e.id)]);

  const have = new Set(local.unlocked.map((u) => u.id));
  const unlocked: Unlocked[] = [
    ...local.unlocked,
    ...remote.achievements
      .filter((a) => !have.has(a.achievement_id) && isDay(a.unlocked_day))
      .map((a) => ({ id: a.achievement_id, t: Date.parse(a.unlocked_at) || 0, day: a.unlocked_day })),
  ];

  const localGoalIds = new Set(local.goals.map((g) => g.id));
  const goals = [
    ...local.goals,
    ...remote.goals
      .map((g) => ({ id: g.id, kind: g.kind, target: g.target, period: g.period, paused: g.paused, created: Date.parse(g.created_at) || 0 }))
      .filter((g) => !localGoalIds.has(g.id) && isValidGoal(g)),
  ].slice(0, 30);

  const pauseKeys = new Set(local.pauses.map((p) => p.from));
  const pauses: Pause[] = [
    ...local.pauses,
    ...remote.pauses.filter((p) => isDay(p.from_day) && !pauseKeys.has(p.from_day)).map((p) => ({ from: p.from_day, to: p.to_day })),
  ];

  return { ...local, events, unlocked, goals, pauses, synced: [...synced] };
}

export async function pullGarden(sb: SupabaseClient, userId: string) {
  const [ev, ach, goals, pauses] = await Promise.all([
    sb.from("activity_events").select("event_key,kind,ref,local_day,created_at").eq("user_id", userId).order("id", { ascending: false }).limit(20000),
    sb.from("user_achievements").select("achievement_id,unlocked_at,unlocked_day").eq("user_id", userId),
    sb.from("garden_goals").select("id,kind,target,period,paused,created_at").eq("user_id", userId),
    sb.from("garden_pauses").select("from_day,to_day").eq("user_id", userId),
  ]);
  // Tables missing (migration not run) or a network error: leave the device's garden as it is.
  if (ev.error || ach.error || goals.error || pauses.error) return false;
  gardenStore.replace(
    mergeRemoteGarden(gardenStore.get(), {
      events: (ev.data ?? []) as RemoteEvent[],
      achievements: ach.data ?? [],
      goals: (goals.data ?? []) as never,
      pauses: pauses.data ?? [],
    }),
  );
  checkUnlocks();
  return true;
}

export async function pushGarden(sb: SupabaseClient, userId: string) {
  const state = gardenStore.get();
  const synced = new Set(state.synced);
  const pending: ActivityEvent[] = state.events.filter((e) => !synced.has(e.id));
  const today = dayOf(Date.now());
  for (let i = 0; i < pending.length; i += 500) {
    const batch = pending.slice(i, i + 500);
    const { data, error } = await sb.rpc("record_activity", {
      p_events: batch.map((e) => ({ kind: e.kind, ref: e.ref, day: e.day })),
      p_today: today,
    });
    if (error) throw error;
    // Events the server rejects (e.g. older than 14 days) stay on this device only.
    const done = new Set(batch.map((e) => e.id));
    const unlocked = ((data as { unlocked?: string[] } | null)?.unlocked ?? []).filter((id) => typeof id === "string");
    gardenStore.set((s) => {
      const have = new Set(s.unlocked.map((u) => u.id));
      const now = Date.now();
      return {
        ...s,
        synced: [...new Set([...s.synced, ...done])],
        unlocked: [...s.unlocked, ...unlocked.filter((id) => !have.has(id)).map((id) => ({ id, t: now, day: today }))],
      };
    });
  }

  const goals = state.goals.map((g) => ({
    id: g.id,
    user_id: userId,
    kind: g.kind,
    target: g.target,
    period: g.period,
    paused: g.paused,
    created_at: new Date(g.created).toISOString(),
    updated_at: new Date().toISOString(),
  }));
  if (goals.length) {
    const { error } = await sb.from("garden_goals").upsert(goals, { onConflict: "id" });
    if (error) throw error;
  }
  const { data: remoteGoals } = await sb.from("garden_goals").select("id").eq("user_id", userId);
  const keep = new Set(state.goals.map((g) => g.id));
  const gone = (remoteGoals ?? []).map((g) => g.id as string).filter((id) => !keep.has(id));
  if (gone.length) await sb.from("garden_goals").delete().eq("user_id", userId).in("id", gone);

  // Pauses: the device's list is the source of truth for this person.
  await sb.from("garden_pauses").delete().eq("user_id", userId);
  if (state.pauses.length) {
    const { error } = await sb.from("garden_pauses").insert(state.pauses.map((p) => ({ user_id: userId, from_day: p.from, to_day: p.to })));
    if (error) throw error;
  }
  const { error } = await sb.from("garden_settings").upsert({
    user_id: userId,
    show_on_dashboard: state.settings.showOnDashboard,
    celebrate: state.settings.celebrate,
    tracking_enabled: state.settings.enabled,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

/** Correct a record on the account too (the device copy is removed by the caller). */
export async function removeRemoteEvent(sb: SupabaseClient, eventId: string) {
  await sb.rpc("remove_activity", { p_event_key: eventId, p_today: dayOf(Date.now()) });
}
