import type { Announcement, AnnouncementInput, AnnouncementLocale } from "@nowly/shared/announcements";
import type { AnnouncementTexts } from "@/features/staff/lib/staff-api";

export type AnnouncementKind = Announcement["kind"];

export type AnnouncementDraft = {
  title: string;
  description: string;
  content: string;
  kind: AnnouncementKind;
  pinned: boolean;
  startsAt: string;
  endsAt: string;
  publishAt: string;
};

export type AnnouncementStatus = "scheduled" | "live" | "ended";

const SOURCE_LOCALE: AnnouncementLocale = "en";
const DEFAULT_SEVERITY = 1;
const PAD = 2;

export const EMPTY_DRAFT: AnnouncementDraft = {
  title: "",
  description: "",
  content: "",
  kind: "normal",
  pinned: false,
  startsAt: "",
  endsAt: "",
  publishAt: ""
};

const pad = (value: number): string => String(value).padStart(PAD, "0");

export const toLocalInputValue = (iso: string | null): string => {
  if (!iso) return "";

  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const fromLocalInputValue = (value: string): string | null => (value ? new Date(value).toISOString() : null);

export const sourceTexts = (item: Announcement): AnnouncementTexts => {
  const translation = item.translations[SOURCE_LOCALE] ?? Object.values(item.translations)[0];
  return {
    title: translation?.title ?? "",
    description: translation?.description ?? "",
    content: translation?.content ?? ""
  };
};

export const draftFromAnnouncement = (item: Announcement): AnnouncementDraft => ({
  ...sourceTexts(item),
  kind: item.kind,
  pinned: item.pinned,
  startsAt: toLocalInputValue(item.startsAt),
  endsAt: toLocalInputValue(item.endsAt),
  publishAt: ""
});

export const isDraftValid = (draft: AnnouncementDraft): boolean => {
  const starts = draft.startsAt ? Date.parse(draft.startsAt) : null;
  const ends = draft.endsAt ? Date.parse(draft.endsAt) : null;
  const publication = draft.publishAt ? Date.parse(draft.publishAt) : null;
  const inOrder = (from: number | null, to: number | null): boolean => from === null || to === null || from < to;
  return draft.title.trim().length > 0 && draft.description.trim().length > 0 && inOrder(starts, ends) && inOrder(publication, ends);
};

export const textsChanged = (draft: AnnouncementDraft, item: Announcement): boolean => {
  const source = sourceTexts(item);
  return draft.title.trim() !== source.title || draft.description.trim() !== source.description || draft.content.trim() !== source.content;
};

export const announcementStatus = (item: Announcement, now: number): AnnouncementStatus | null => {
  if ((item.expiresAt && Date.parse(item.expiresAt) <= now) || (item.endsAt && Date.parse(item.endsAt) <= now)) return "ended";

  if (Date.parse(item.publishedAt) > now || (item.startsAt && Date.parse(item.startsAt) > now)) return "scheduled";

  return item.endsAt || item.expiresAt ? "live" : null;
};

export const buildInput = (draft: AnnouncementDraft, translations: AnnouncementInput["translations"], previous?: Announcement): AnnouncementInput => {
  const isMaintenance = draft.kind === "maintenance";
  const severity = draft.kind === "warning" ? (previous?.severity ?? DEFAULT_SEVERITY) : null;
  return {
    translations,
    kind: draft.kind,
    severity,
    pinned: draft.pinned,
    startsAt: isMaintenance ? fromLocalInputValue(draft.startsAt) : (previous?.startsAt ?? null),
    endsAt: isMaintenance ? fromLocalInputValue(draft.endsAt) : (previous?.endsAt ?? null),
    expiresAt: previous?.expiresAt ?? null
  };
};

export const keepTranslations = (item: Announcement, draft: AnnouncementDraft): AnnouncementInput["translations"] => ({
  ...item.translations,
  [SOURCE_LOCALE]: {
    title: draft.title.trim(),
    description: draft.description.trim(),
    content: draft.content.trim()
  }
});