export const KINDS = ["event", "announcement", "volunteer", "support"] as const;
export type PostKind = (typeof KINDS)[number];
export const ACCESS_FEATURES = ["sign_language", "captions", "step_free", "quiet_space", "large_print", "online"] as const;
export type AccessFeature = (typeof ACCESS_FEATURES)[number];

export interface CommunityPost {
  id: string;
  kind: PostKind;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string | null;
  location: string | null;
  is_online: boolean;
  organizer: string | null;
  accessibility: Partial<Record<AccessFeature, boolean>>;
  status: "pending" | "approved" | "rejected";
  created_by: string | null;
  created_at: string;
}

export const POST_COLUMNS = "id,kind,title,description,starts_at,ends_at,location,is_online,organizer,accessibility,status,created_by,created_at";

export type Draft = {
  kind: PostKind;
  title: string;
  description: string;
  starts_at: string; // datetime-local value
  ends_at: string;
  location: string;
  is_online: boolean;
  organizer: string;
  accessibility: AccessFeature[];
};

export type DraftErrors = Partial<Record<"title" | "description" | "starts_at" | "ends_at" | "location", true>>;

/** Validates a submission before it is sent (the database enforces the same limits). */
export function validateDraft(d: Draft): DraftErrors {
  const e: DraftErrors = {};
  const title = d.title.trim();
  if (title.length < 4 || title.length > 160) e.title = true;
  const desc = d.description.trim();
  if (desc.length < 20 || desc.length > 4000) e.description = true;
  const start = Date.parse(d.starts_at);
  if (!Number.isFinite(start)) e.starts_at = true;
  if (d.ends_at) {
    const end = Date.parse(d.ends_at);
    if (!Number.isFinite(end) || (Number.isFinite(start) && end < start)) e.ends_at = true;
  }
  if (!d.is_online && d.kind === "event" && d.location.trim().length < 2) e.location = true;
  if (d.location.length > 200) e.location = true;
  return e;
}

export function toRow(d: Draft, userId: string) {
  const accessibility: Partial<Record<AccessFeature, boolean>> = {};
  for (const f of d.accessibility) if ((ACCESS_FEATURES as readonly string[]).includes(f)) accessibility[f] = true;
  return {
    kind: d.kind,
    title: d.title.trim().slice(0, 160),
    description: d.description.trim().slice(0, 4000),
    starts_at: new Date(d.starts_at).toISOString(),
    ends_at: d.ends_at ? new Date(d.ends_at).toISOString() : null,
    location: d.location.trim().slice(0, 200) || null,
    is_online: d.is_online,
    organizer: d.organizer.trim().slice(0, 120) || null,
    accessibility,
    status: "pending" as const,
    created_by: userId,
  };
}

/** Upcoming first; announcements and support initiatives stay listed for 30 days. */
export function isCurrent(p: Pick<CommunityPost, "kind" | "starts_at" | "ends_at">, now: number): boolean {
  const end = p.ends_at ? Date.parse(p.ends_at) : Date.parse(p.starts_at);
  if (p.kind === "event" || p.kind === "volunteer") return end >= now - 6 * 3600_000;
  return Date.parse(p.starts_at) >= now - 30 * 86400_000;
}
