import { getDb } from "@/db/client";
import { recordAdminAction, type AuditActor } from "@/features/admin/audit.service";
import { creatorPresence } from "@nowly/database/schema/creator";
import { presence, presenceAnnouncement } from "@nowly/database/schema/presence";
import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import { presenceAnnouncementForVersion, latestPresenceAnnouncementPayload, publishPresenceAnnouncementNow, schedulePresenceAnnouncement, announcementSummary, type AnnouncementSummary } from "./queue";
import { PresenceAnnouncementError } from "./errors";
import { buildPresenceAnnouncementInput, presenceAnnouncementAuthorName, presenceAnnouncementName } from "./payload";
import { renderPresenceAnnouncementImage } from "../presence-announcement";

const CODE_PRESENCES_LIMIT = 500;

type AnnouncementRow = typeof presenceAnnouncement.$inferSelect;

export type PublishedCodePresence = {
  slug: string;
  name: string;
  version: string | null;
  author: string | null;
  updatedAt: string;
  announcement: AnnouncementSummary | null;
};

const latestBySlug = (rows: AnnouncementRow[]): Map<string, AnnouncementRow> => {
  const pending = new Map<string, AnnouncementRow>();
  const sent = new Map<string, AnnouncementRow>();

  for (const row of rows) {
    if (row.status === "scheduled") {
      const current = pending.get(row.slug);
      if (!current || row.scheduledFor < current.scheduledFor) pending.set(row.slug, row);
    } else {
      const current = sent.get(row.slug);
      const time = row.sentAt?.getTime() ?? 0;
      const currentTime = current?.sentAt?.getTime() ?? 0;
      if (!current || time > currentTime || (time === currentTime && row.createdAt > current.createdAt)) sent.set(row.slug, row);
    }
  }

  return new Map([...sent, ...pending]);
};

export const listPublishedCodePresences = async (): Promise<PublishedCodePresence[]> => {
  const db = getDb();
  const rows = await db
    .select({
      slug: presence.slug,
      metadata: presence.metadata,
      version: presence.version,
      updatedAt: presence.updatedAt
    })
    .from(presence)
    .leftJoin(creatorPresence, eq(creatorPresence.slug, presence.slug))
    .where(and(eq(presence.archived, false), isNull(creatorPresence.slug)))
    .orderBy(desc(presence.updatedAt))
    .limit(CODE_PRESENCES_LIMIT);

  if (rows.length === 0) return [];

  const slugs = rows.map((row) => row.slug);

  const announcements = await db.select().from(presenceAnnouncement).where(inArray(presenceAnnouncement.slug, slugs));

  const latest = latestBySlug(announcements);

  return rows.map((row) => {
    const announcement = latest.get(row.slug);
    const current = announcement && (!row.version || announcement.version === row.version) ? announcement : null;

    return {
      slug: row.slug,
      name: presenceAnnouncementName(row.metadata, row.slug),
      version: row.version ?? null,
      author: presenceAnnouncementAuthorName(row.metadata),
      updatedAt: row.updatedAt.toISOString(),
      announcement: current ? announcementSummary(current) : null
    };
  });
};

export const scheduleCodePresenceAnnouncement = async (input: {
  slug: string;
  actor: AuditActor;
}): Promise<AnnouncementSummary> => {
  const payload = await buildPresenceAnnouncementInput(input.slug);

  if (!payload) throw new PresenceAnnouncementError("PRESENCE_NOT_FOUND", "This presence does not exist.");

  const existing = await presenceAnnouncementForVersion(input.slug, payload.version);

  if (existing) return existing;

  const scheduled = await schedulePresenceAnnouncement(payload);

  if (!scheduled) throw new PresenceAnnouncementError("ANNOUNCEMENT_UNAVAILABLE", "Discord announcements are not configured.");

  await recordAdminAction(getDb(), input.actor, {
    action: "presence.announcement.schedule",
    targetType: "presence",
    targetId: input.slug,
    details: {
      announcementId: scheduled.id,
      scheduledFor: scheduled.scheduledFor,
      version: payload.version
    }
  });

  return scheduled;
};

export const renderCodePresenceAnnouncementImage = async (slug: string): Promise<Buffer | null> => {
  const input = await buildPresenceAnnouncementInput(slug);

  if (!input) throw new PresenceAnnouncementError("PRESENCE_NOT_FOUND", "This presence does not exist.");

  const stored = await latestPresenceAnnouncementPayload(slug);

  const payload = stored && stored.version === input.version ? stored : input;

  return renderPresenceAnnouncementImage(payload);
};

export const publishCodePresenceAnnouncementNow = async (input: {
  slug: string;
  actor: AuditActor;
}): Promise<AnnouncementSummary> => {
  const published = await publishPresenceAnnouncementNow({
    slug: input.slug,
    actor: input.actor
  });

  if (!published) throw new PresenceAnnouncementError("ANNOUNCEMENT_NOT_SCHEDULED", "No announcement is scheduled for this presence.");

  return published;
};