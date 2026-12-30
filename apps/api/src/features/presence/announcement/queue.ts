import { getDb } from "@/db/client";
import { recordAdminAction, type AuditActor } from "@/features/admin/audit.service";
import { postPresenceAnnouncement, type PresenceAnnouncement } from "@/features/presence/presence-announcement";
import { serverEnv } from "@nowly/env/server";
import { presenceAnnouncement } from "@nowly/database/schema/presence";
import { and, asc, desc, eq, isNull, lt, lte, or } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { slotCandidates } from "./slots";

const LEASE_MS = 5 * 60_000;
const RETRY_MS = 5 * 60_000;
const POLL_MS = 30_000;
const ERROR_MAX_LENGTH = 300;

type Row = typeof presenceAnnouncement.$inferSelect;

export type AnnouncementSummary = {
  id: string;
  scheduledFor: string;
  status: "scheduled" | "sent";
  sentAt: string | null;
};

export const announcementSummary = (row: Pick<Row, "id" | "scheduledFor" | "status" | "sentAt">): AnnouncementSummary => ({
  id: row.id,
  scheduledFor: row.scheduledFor.toISOString(),
  status: row.status === "sent" ? "sent" : "scheduled",
  sentAt: row.sentAt ? row.sentAt.toISOString() : null
});

const unlocked = (now: Date) => or(isNull(presenceAnnouncement.lockedUntil), lt(presenceAnnouncement.lockedUntil, now));

const due = (now: Date) => and(eq(presenceAnnouncement.status, "scheduled"), lte(presenceAnnouncement.scheduledFor, now), unlocked(now));

export const schedulePresenceAnnouncement = async (input: PresenceAnnouncement, now = new Date()): Promise<AnnouncementSummary | null> => {
  if (!serverEnv.DISCORD_WEBHOOK_PRESENCE_URL) return null;

  const db = getDb();

  for (const scheduledFor of slotCandidates(now)) {
    const [row] = await db
      .insert(presenceAnnouncement)
      .values({
        id: randomUUID(),
        slug: input.slug,
        version: input.version,
        kind: input.kind,
        payload: input,
        scheduledFor,
        createdAt: now,
        updatedAt: now
      })
      .onConflictDoNothing()
      .returning();

    if (row) return announcementSummary(row);
  }

  return null;
};

const claimNextDue = async (): Promise<Row | null> => {
  const db = getDb();
  const now = new Date();
  const [next] = await db
    .select()
    .from(presenceAnnouncement)
    .where(due(now))
    .orderBy(asc(presenceAnnouncement.scheduledFor), asc(presenceAnnouncement.createdAt))
    .limit(1);

  if (!next) return null;

  const [row] = await db
    .update(presenceAnnouncement)
    .set({
      lockedUntil: new Date(now.getTime() + LEASE_MS),
      updatedAt: now
    })
    .where(and(eq(presenceAnnouncement.id, next.id), due(now)))
    .returning();

  return row ?? claimNextDue();
};

const markSent = async (row: Row, sentAt: Date): Promise<void> => {
  await getDb()
    .update(presenceAnnouncement)
    .set({
      status: "sent",
      sentAt,
      lockedUntil: null,
      lastError: null,
      attempts: row.attempts + 1,
      updatedAt: sentAt
    })
    .where(eq(presenceAnnouncement.id, row.id));
};

const markFailed = async (row: Row, error: unknown): Promise<void> => {
  const now = new Date();

  await getDb()
    .update(presenceAnnouncement)
    .set({
      lockedUntil: new Date(now.getTime() + RETRY_MS),
      lastError: (error instanceof Error ? error.message : "Unknown error").slice(0, ERROR_MAX_LENGTH),
      attempts: row.attempts + 1,
      updatedAt: now
    })
    .where(eq(presenceAnnouncement.id, row.id));
};

const processDue = async (): Promise<void> => {
  if (!serverEnv.DISCORD_WEBHOOK_PRESENCE_URL) return;

  for (let row = await claimNextDue(); row; row = await claimNextDue()) {
    try {
      await postPresenceAnnouncement(row.payload as PresenceAnnouncement);
      await markSent(row, new Date());
    } catch (error) {
      console.warn(`Presence announcement failed for ${row.slug}`, error);
      await markFailed(row, error);
    }
  }
};

let running: Promise<void> | null = null;

export const processDuePresenceAnnouncements = (): Promise<void> =>
  (running ??= processDue().finally(() => {
    running = null;
  }));

export const kickPresenceAnnouncements = (): void => {
  void processDuePresenceAnnouncements().catch((error: unknown) => console.warn("Presence announcements stopped.", error));
};

export const startPresenceAnnouncements = (): void => {
  kickPresenceAnnouncements();
  setInterval(kickPresenceAnnouncements, POLL_MS);
};

export const publishPresenceAnnouncementNow = async (input: {
  slug: string;
  actor: AuditActor;
}): Promise<AnnouncementSummary | null> => {
  const db = getDb();
  const now = new Date();
  const [next] = await db
    .select()
    .from(presenceAnnouncement)
    .where(and(eq(presenceAnnouncement.slug, input.slug), eq(presenceAnnouncement.status, "scheduled"), unlocked(now)))
    .orderBy(asc(presenceAnnouncement.scheduledFor), asc(presenceAnnouncement.createdAt))
    .limit(1);

  if (!next) return null;

  const [claimed] = await db
    .update(presenceAnnouncement)
    .set({
      lockedUntil: new Date(now.getTime() + LEASE_MS),
      updatedAt: now
    })
    .where(and(eq(presenceAnnouncement.id, next.id), eq(presenceAnnouncement.status, "scheduled"), unlocked(now)))
    .returning();

  if (!claimed) return null;

  try {
    await postPresenceAnnouncement(claimed.payload as PresenceAnnouncement);
  } catch (error) {
    await markFailed(claimed, error);
    throw error;
  }

  const sentAt = new Date();

  await db.transaction(async (tx) => {
    await tx
      .update(presenceAnnouncement)
      .set({
        status: "sent",
        sentAt,
        lockedUntil: null,
        lastError: null,
        attempts: claimed.attempts + 1,
        updatedAt: sentAt
      })
      .where(eq(presenceAnnouncement.id, claimed.id));
    await recordAdminAction(tx, input.actor, {
      action: "presence.announcement.publish",
      targetType: "presence",
      targetId: claimed.slug,
      details: {
        announcementId: claimed.id,
        scheduledFor: claimed.scheduledFor.toISOString()
      }
    });
  });

  return announcementSummary({
    ...claimed,
    status: "sent",
    sentAt
  });
};

export const presenceAnnouncementForVersion = async (slug: string, version: string): Promise<AnnouncementSummary | null> => {
  const db = getDb();
  const [pending] = await db
    .select()
    .from(presenceAnnouncement)
    .where(and(eq(presenceAnnouncement.slug, slug), eq(presenceAnnouncement.version, version), eq(presenceAnnouncement.status, "scheduled")))
    .orderBy(asc(presenceAnnouncement.scheduledFor), asc(presenceAnnouncement.createdAt))
    .limit(1);

  if (pending) return announcementSummary(pending);

  const [sent] = await db
    .select()
    .from(presenceAnnouncement)
    .where(and(eq(presenceAnnouncement.slug, slug), eq(presenceAnnouncement.version, version), eq(presenceAnnouncement.status, "sent")))
    .orderBy(desc(presenceAnnouncement.sentAt), desc(presenceAnnouncement.createdAt))
    .limit(1);

  return sent ? announcementSummary(sent) : null;
};

// The pending announcement, else the last one sent.
const latestRow = async (slug: string): Promise<Row | null> => {
  const db = getDb();
  const [pending] = await db
    .select()
    .from(presenceAnnouncement)
    .where(and(eq(presenceAnnouncement.slug, slug), eq(presenceAnnouncement.status, "scheduled")))
    .orderBy(asc(presenceAnnouncement.scheduledFor), asc(presenceAnnouncement.createdAt))
    .limit(1);

  if (pending) return pending;

  const [sent] = await db
    .select()
    .from(presenceAnnouncement)
    .where(and(eq(presenceAnnouncement.slug, slug), eq(presenceAnnouncement.status, "sent")))
    .orderBy(desc(presenceAnnouncement.sentAt), desc(presenceAnnouncement.createdAt))
    .limit(1);

  return sent ?? null;
};

export const latestPresenceAnnouncement = async (slug: string): Promise<AnnouncementSummary | null> => {
  const row = await latestRow(slug);

  return row ? announcementSummary(row) : null;
};

export const latestPresenceAnnouncementPayload = async (slug: string): Promise<PresenceAnnouncement | null> => {
  const row = await latestRow(slug);

  return row ? (row.payload as PresenceAnnouncement) : null;
};