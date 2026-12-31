import { getDb } from "@/db/client";
import { presenceAnnouncementAuthorName, presenceAnnouncementName } from "@/features/presence/announcement/payload";
import { refreshPresenceCatalog } from "@/features/presence/catalog-cache";
import { getVersionHistory, setArchived } from "@/features/presence/presence.repository";
import { processPresenceSync } from "@/features/presence/presence.sync";
import { checkCreatorImage, type CreatorImage, type CreatorImageKind } from "@/features/presence-submissions/submission-images";
import { updatePresenceAssetOnBase } from "@/features/presence-submissions/nolo-repository";
import { purgeCloudflareFiles } from "@/shared/cloudflare";
import { githubInstallationClient, hasGithubApp } from "@/shared/github-app";
import { hasObjectStorage, objectStorage } from "@/shared/object-storage";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { serverEnv } from "@nowly/env/server";
import { presence } from "@nowly/database/schema/presence";
import { eq } from "drizzle-orm";
import { recordAdminAction, type AuditActor } from "./audit.service";

export type PresenceAssetKind = CreatorImageKind;

export type PresenceAssetErrorCode = "INVALID_IMAGE" | "PRESENCE_NOT_FOUND" | "REPOSITORY_UNAVAILABLE" | "STORAGE_UNAVAILABLE" | "PUBLISH_FAILED";

const STATUS_BY_CODE: Record<PresenceAssetErrorCode, 404 | 422 | 502 | 503> = {
  INVALID_IMAGE: 422,
  PRESENCE_NOT_FOUND: 404,
  REPOSITORY_UNAVAILABLE: 503,
  STORAGE_UNAVAILABLE: 503,
  PUBLISH_FAILED: 502
};

export class PresenceAssetError extends Error {
  readonly code: PresenceAssetErrorCode;
  readonly status: 404 | 422 | 502 | 503;
  readonly detail: string;
  readonly reason?: string;

  constructor(code: PresenceAssetErrorCode, detail: string, reason?: string) {
    super(code);
    this.code = code;
    this.status = STATUS_BY_CODE[code];
    this.detail = detail;
    this.reason = reason;
  }
}

const ASSET_LABEL: Record<PresenceAssetKind, string> = {
  thumbnail: "banner",
  logo: "logo",
  icon: "icon"
};

const CHANGELOG: Record<PresenceAssetKind, string> = {
  thumbnail: "Updated the banner.",
  logo: "Updated the logo.",
  icon: "Updated the icon."
};

const bumpPatch = (version: string): string => {
  const parts = version.split(".").map(Number);

  if (parts.length < 3 || parts.some((part) => !Number.isFinite(part))) return "1.0.1";

  parts[2] = (parts[2] || 0) + 1;
  return parts.join(".");
};

const assetUrl = (slug: string, fileName: string): string =>
  `${serverEnv.R2_PUBLIC_URL.replace(/\/$/, "")}/presences/${encodeURIComponent(slug)}/assets/${encodeURIComponent(fileName)}`;

const uploadAsset = async (slug: string, version: string, image: CreatorImage): Promise<void> => {
  const storage = objectStorage();
  const latestKey = `presences/${slug}/assets/${image.fileName}`;
  const versionedKey = `presences/${slug}/versions/${version}/assets/${image.fileName}`;

  await Promise.all([
    storage.send(
      new PutObjectCommand({
        Bucket: serverEnv.R2_BUCKET,
        Key: latestKey,
        Body: image.bytes,
        ContentType: image.contentType,
        CacheControl: "public, max-age=3600"
      })
    ),
    storage.send(
      new PutObjectCommand({
        Bucket: serverEnv.R2_BUCKET,
        Key: versionedKey,
        Body: image.bytes,
        ContentType: image.contentType,
        CacheControl: "public, max-age=31536000, immutable"
      })
    )
  ]);
};

export const updatePresenceAsset = async (input: {
  actor: AuditActor;
  slug: string;
  kind: PresenceAssetKind;
  image: string;
}): Promise<{
  slug: string;
  kind: PresenceAssetKind;
  fileName: string;
  version: string;
  commit: string;
}> => {
  const [row] = await getDb()
    .select({
      slug: presence.slug,
      version: presence.version,
      metadata: presence.metadata,
      archived: presence.archived
    })
    .from(presence)
    .where(eq(presence.slug, input.slug))
    .limit(1);

  if (!row) throw new PresenceAssetError("PRESENCE_NOT_FOUND", "This presence does not exist.");

  const checked = await checkCreatorImage(input.kind, input.image);

  if ("ok" in checked) throw new PresenceAssetError("INVALID_IMAGE", "The image is not valid.", checked.reason);

  if (!hasGithubApp()) {
    throw new PresenceAssetError("REPOSITORY_UNAVAILABLE", "The presences repository cannot be reached right now.");
  }

  if (!hasObjectStorage()) {
    throw new PresenceAssetError("STORAGE_UNAVAILABLE", "Presence storage is not configured.");
  }

  const history = await getVersionHistory(row.slug);

  const latest = history[0] ?? null;
  const isNew = !row.version && !latest?.version;
  const version = isNew ? "1.0.0" : bumpPatch(row.version ?? latest?.version ?? "1.0.0");
  let commit: string | null = null;

  try {
    const github = await githubInstallationClient();

    const updated = await updatePresenceAssetOnBase(github, {
      slug: row.slug,
      kind: input.kind,
      fileName: checked.fileName,
      bytes: checked.bytes,
      message: `chore(${row.slug}): update the ${ASSET_LABEL[input.kind]}`
    });
    commit = updated?.commit ?? null;
  } catch (error) {
    console.warn(`Presence asset commit failed for ${row.slug}`, error);
    throw new PresenceAssetError("REPOSITORY_UNAVAILABLE", "The presences repository cannot be reached right now.");
  }

  if (!commit) throw new PresenceAssetError("PRESENCE_NOT_FOUND", "The presence folder was not found in the repository.");

  try {
    await uploadAsset(row.slug, version, checked);
  } catch (error) {
    console.warn(`Presence asset upload failed for ${row.slug}`, error);
    throw new PresenceAssetError("STORAGE_UNAVAILABLE", "The image could not be uploaded to the CDN.");
  }

  await purgeCloudflareFiles([assetUrl(row.slug, checked.fileName)]).catch((error: unknown) => {
    console.warn(`Cloudflare purge failed for ${row.slug}/${checked.fileName}`, error);
  });

  const metadata = row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata) ? (row.metadata as Record<string, unknown>) : {};
  const nextMetadata = {
    ...metadata,
    slug: row.slug,
    version
  };
  const author = latest?.author ?? presenceAnnouncementAuthorName(metadata) ?? undefined;
  const authorGithub = latest?.authorGithub ?? undefined;
  const color = typeof metadata.color === "string" ? metadata.color : undefined;

  try {
    await processPresenceSync({
      presences: [
        {
          slug: row.slug,
          type: isNew ? "new" : "modified",
          name: presenceAnnouncementName(nextMetadata, row.slug),
          ...(author ? { author } : {}),
          ...(authorGithub ? { authorGithub } : {}),
          version,
          versionType: isNew ? "new" : "patch",
          ...(color ? { color } : {}),
          changelog: CHANGELOG[input.kind],
          changedFiles: [`assets/${checked.fileName}`],
          metadata: nextMetadata
        }
      ]
    });

    if (row.archived) {
      await setArchived(row.slug, true);
      await refreshPresenceCatalog();
    }
  } catch (error) {
    console.warn(`Presence asset publication failed for ${row.slug}`, error);
    throw new PresenceAssetError("PUBLISH_FAILED", "The image was committed but the update could not be published.");
  }

  await recordAdminAction(getDb(), input.actor, {
    action: "presence.asset.update",
    targetType: "presence",
    targetId: row.slug,
    details: {
      kind: input.kind,
      fileName: checked.fileName,
      commit,
      version
    }
  });

  return {
    slug: row.slug,
    kind: input.kind,
    fileName: checked.fileName,
    version,
    commit
  };
};