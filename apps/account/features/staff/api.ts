import { apiFetch as request, ensureOk, isRecord } from "@/lib/api-client";
import type { AdminUser } from "@/features/account/lib/account-api";
import type { SubmissionAnnouncement } from "@/features/account/lib/submission-api";
import type { UserRole } from "@nowly/shared/roles";
import type { Announcement, AnnouncementInput } from "@nowly/shared/announcements";

export type AuditEvent = {
  id: string;
  actorId: string | null;
  actorKind: string;
  actorName: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  details: unknown;
  createdAt: string;
};

export type PresenceEntry = {
  slug: string;
  name: string;
};

export type RepositoryRemoval = "removed" | "missing" | "failed" | "disabled";

export const fetchTeam = async (): Promise<AdminUser[]> => {
  const body = (await (await ensureOk(await request("/admin/users/staff"))).json()) as {
    users: AdminUser[];
  };
  return body.users;
};

export const setAdminUserRole = async (userId: string, role: UserRole): Promise<void> => {
  await ensureOk(
    await request(`/admin/users/${encodeURIComponent(userId)}/role`, {
      method: "PUT",
      body: JSON.stringify({ role })
    })
  );
};

export const fetchAuditEvents = async (before?: string): Promise<AuditEvent[]> => {
  const query = before ? `?before=${encodeURIComponent(before)}` : "";
  const body = (await (await ensureOk(await request(`/admin/audit${query}`))).json()) as {
    events: AuditEvent[];
  };
  return body.events;
};

export const fetchPublicPresences = async (): Promise<PresenceEntry[]> => {
  const body: unknown = await (await ensureOk(await request("/presences"))).json();

  const list = Array.isArray(body) ? body : [];

  return list.flatMap((entry): PresenceEntry[] => {
    if (!isRecord(entry) || typeof entry.slug !== "string") return [];

    const metadata = isRecord(entry.metadata) ? entry.metadata : null;
    const name = typeof entry.name === "string" ? entry.name : metadata && typeof metadata.name === "string" ? metadata.name : entry.slug;
    return [
      {
        slug: entry.slug,
        name
      }
    ];
  });
};

export const fetchHiddenPresences = async (): Promise<PresenceEntry[]> => {
  const body = (await (await ensureOk(await request("/admin/presences/hidden"))).json()) as {
    presences: PresenceEntry[];
  };
  return body.presences;
};

export type CreatorCodeLock = {
  slug: string;
  locked: boolean | null;
};

export const fetchCreatorCodeLocks = async (): Promise<CreatorCodeLock[]> => {
  const body = (await (await ensureOk(await request("/admin/presences/code-locks"))).json()) as {
    presences: CreatorCodeLock[];
  };
  return body.presences;
};

export const setCreatorCodeLocked = async (slug: string, locked: boolean): Promise<void> => {
  await ensureOk(
    await request(`/admin/presences/${encodeURIComponent(slug)}/code-lock`, {
      method: "PUT",
      body: JSON.stringify({ locked })
    })
  );
};

export const setPresenceHidden = async (slug: string, hidden: boolean): Promise<void> => {
  await ensureOk(
    await request(`/admin/presences/${encodeURIComponent(slug)}/hidden`, {
      method: "PUT",
      body: JSON.stringify({ hidden })
    })
  );
};

export const deletePresence = async (slug: string): Promise<RepositoryRemoval> => {
  const body = (await (await ensureOk(await request(`/admin/presences/${encodeURIComponent(slug)}`, { method: "DELETE" }))).json()) as {
    repository: RepositoryRemoval;
  };
  return body.repository;
};

export type AnnouncementTexts = {
  title: string;
  description: string;
  content: string;
};

export type AnnouncementTranslation = {
  id: string;
  hidden: boolean;
  failed: boolean;
};

export type ManagedAnnouncements = {
  items: Announcement[];
  translating: AnnouncementTranslation[];
};

export const fetchManagedAnnouncements = async (): Promise<ManagedAnnouncements> => {
  const body = (await (await ensureOk(await request("/announcements/manage"))).json()) as {
    items: Announcement[];
    translating?: AnnouncementTranslation[];
  };
  return {
    items: body.items,
    translating: body.translating ?? []
  };
};

export const createAnnouncement = async (input: AnnouncementInput, publishAt: string | undefined): Promise<void> => {
  await ensureOk(
    await request("/announcements", {
      method: "POST",
      body: JSON.stringify({
        ...input,
        translate: true,
        publishAt
      })
    })
  );
};

export const updateAnnouncement = async (id: string, input: AnnouncementInput, translate?: boolean): Promise<void> => {
  await ensureOk(
    await request(`/announcements/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({ ...input, translate })
    })
  );
};

export const deleteAnnouncement = async (id: string): Promise<void> => {
  await ensureOk(await request(`/announcements/${encodeURIComponent(id)}`, { method: "DELETE" }));
};

export type PublishedCodePresence = {
  slug: string;
  name: string;
  version: string | null;
  author: string | null;
  updatedAt: string;
  announcement: SubmissionAnnouncement | null;
};

export const fetchPublishedCodePresences = async (): Promise<PublishedCodePresence[]> => {
  const body = (await (await ensureOk(await request("/presence-announcements/published"))).json()) as {
    items: PublishedCodePresence[];
  };
  return body.items;
};

export const schedulePresenceAnnouncement = async (slug: string): Promise<SubmissionAnnouncement> =>
  (await (await ensureOk(await request(`/presence-announcements/${encodeURIComponent(slug)}/schedule`, { method: "POST" }))).json()) as SubmissionAnnouncement;

export const publishPresenceAnnouncementNow = async (slug: string): Promise<void> => {
  await ensureOk(await request(`/presence-announcements/${encodeURIComponent(slug)}/publish-now`, { method: "POST" }));
};

export const downloadPresenceAnnouncementImage = async (slug: string, filename: string): Promise<void> => {
  const response = await ensureOk(await request(`/presence-announcements/${encodeURIComponent(slug)}/image`));

  const url = URL.createObjectURL(await response.blob());
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};