import { getDb } from "@/db/client";
import type { Executor } from "@nowly/database/client";
import { user } from "@nowly/database/schema/auth";
import { staffNotification } from "@nowly/database/schema/notification";
import { and, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { randomUUID } from "node:crypto";

const NOTIFICATION_LIMIT = 50;
const STAFF_ROLES = ["moderator", "admin"];

export const STAFF_NOTIFICATION_KINDS = ["submission_submitted", "report_created", "report_message"] as const;

export type StaffNotificationKind = (typeof STAFF_NOTIFICATION_KINDS)[number];

export type StaffNotificationDetails = Record<string, unknown>;

export type StaffNotificationView = {
  id: string;
  kind: StaffNotificationKind;
  targetId: string;
  subject: string;
  actorName: string | null;
  preview: string | null;
  details: StaffNotificationDetails;
  readAt: string | null;
  createdAt: string;
};

export type RecordNotificationInput = {
  kind: StaffNotificationKind;
  targetId: string;
  subject: string;
  actorName?: string | null;
  preview?: string | null;
  details?: StaffNotificationDetails;
  excludeUserId?: string | null;
};

export type DeliveredNotification = {
  userId: string;
  notification: StaffNotificationView;
};

const toView = (row: typeof staffNotification.$inferSelect): StaffNotificationView => ({
  id: row.id,
  kind: row.kind as StaffNotificationKind,
  targetId: row.targetId,
  subject: row.subject,
  actorName: row.actorName,
  preview: row.preview,
  details: typeof row.details === "object" && row.details !== null ? (row.details as StaffNotificationDetails) : {},
  readAt: row.readAt?.toISOString() ?? null,
  createdAt: row.createdAt.toISOString()
});

export const recordStaffNotifications = async (executor: Executor, input: RecordNotificationInput): Promise<DeliveredNotification[]> => {
  const recipients = await executor.select({ id: user.id }).from(user).where(inArray(user.role, STAFF_ROLES));
  const userIds = recipients.map((recipient) => recipient.id).filter((id) => id !== input.excludeUserId);

  if (userIds.length === 0) return [];

  const rows = await executor
    .insert(staffNotification)
    .values(
      userIds.map((userId) => ({
        id: randomUUID(),
        userId,
        kind: input.kind,
        targetId: input.targetId,
        subject: input.subject,
        actorName: input.actorName ?? null,
        preview: input.preview ?? null,
        details: input.details ?? {}
      }))
    )
    .returning();
  return rows.map((row) => ({
    userId: row.userId,
    notification: toView(row)
  }));
};

export const listStaffNotifications = async (userId: string): Promise<{
  items: StaffNotificationView[];
  unread: number;
}> => {
  const db = getDb();
  const [rows, unreadRows] = await Promise.all([
    db
      .select()
      .from(staffNotification)
      .where(eq(staffNotification.userId, userId))
      .orderBy(desc(staffNotification.createdAt), desc(staffNotification.id))
      .limit(NOTIFICATION_LIMIT),
    db
      .select({ total: count() })
      .from(staffNotification)
      .where(and(eq(staffNotification.userId, userId), isNull(staffNotification.readAt)))
  ]);
  return {
    items: rows.map(toView),
    unread: unreadRows[0]?.total ?? 0
  };
};

export const markStaffNotificationRead = async (userId: string, id: string): Promise<StaffNotificationView | null> => {
  const db = getDb();
  const [row] = await db
    .select()
    .from(staffNotification)
    .where(and(eq(staffNotification.id, id), eq(staffNotification.userId, userId)))
    .limit(1);

  if (!row) return null;
  if (row.readAt) return toView(row);

  const [updated] = await db
    .update(staffNotification)
    .set({ readAt: new Date() })
    .where(and(eq(staffNotification.id, id), eq(staffNotification.userId, userId), isNull(staffNotification.readAt)))
    .returning();
  return toView(updated ?? row);
};

export const markAllStaffNotificationsRead = async (userId: string): Promise<number> => {
  const updated = await getDb()
    .update(staffNotification)
    .set({ readAt: new Date() })
    .where(and(eq(staffNotification.userId, userId), isNull(staffNotification.readAt)))
    .returning({ id: staffNotification.id });
  return updated.length;
};

export const deleteStaffNotificationsForTarget = async (executor: Executor, targetId: string): Promise<void> => {
  await executor.delete(staffNotification).where(eq(staffNotification.targetId, targetId));
};