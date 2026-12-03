import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { serverEnv } from "@nowly/env/server";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { hasObjectStorage, objectStorage } from "@/shared/object-storage";

export const STORAGE_KEY =
  /^cosmetics\/(themes|companions|ambiences|effects|calendars|decors)\/[0-9]{4}_[0-9]{2}_[0-9]{2}_[a-z0-9_]{1,64}-[a-f0-9]{12}\/package\.json$/;

const localDir = (): string | null => (process.env.NODE_ENV === "production" ? null : (process.env.COSMETICS_LOCAL_DIR ?? null));

export const hasCosmeticStorage = (): boolean => hasObjectStorage() || localDir() !== null;

const localPath = (directory: string, key: string): string | null => {
  const root = resolve(directory);
  const path = resolve(root, key);
  return STORAGE_KEY.test(key) && path.startsWith(root + sep) ? path : null;
};

export const cosmeticPackageUrl = (key: string): string =>
  hasObjectStorage() ? `${serverEnv.R2_PUBLIC_URL.replace(/\/$/, "")}/${key}` : `${serverEnv.BETTER_AUTH_URL.replace(/\/$/, "")}/cosmetics/local/${key}`;

export const putCosmeticPackage = async (key: string, body: string): Promise<void> => {
  if (hasObjectStorage()) {
    await objectStorage().send(
      new PutObjectCommand({
        Bucket: serverEnv.R2_BUCKET,
        Key: key,
        Body: body,
        ContentType: "application/json",
        CacheControl: "public, max-age=31536000, immutable"
      })
    );
    return;
  }

  const directory = localDir();
  const path = directory ? localPath(directory, key) : null;

  if (!path) throw new Error("Cosmetic storage is not configured");

  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, body, "utf8");
};

export const deleteCosmeticPackage = async (key: string): Promise<void> => {
  if (!STORAGE_KEY.test(key)) return;

  if (hasObjectStorage()) {
    await objectStorage().send(
      new DeleteObjectCommand({
        Bucket: serverEnv.R2_BUCKET,
        Key: key
      })
    );
    return;
  }

  const directory = localDir();
  const path = directory ? localPath(directory, key) : null;

  if (path) await rm(path, { force: true });
};

export const readCosmeticPackage = async (key: string): Promise<string | null> => {
  if (!STORAGE_KEY.test(key)) return null;

  if (hasObjectStorage()) {
    try {
      const object = await objectStorage().send(
        new GetObjectCommand({
          Bucket: serverEnv.R2_BUCKET,
          Key: key
        })
      );
      return (await object.Body?.transformToString("utf8")) ?? null;
    } catch {
      return null;
    }
  }

  const directory = localDir();
  const path = directory ? localPath(directory, key) : null;

  return path ? readFile(path, "utf8").catch(() => null) : null;
};

export const servesLocalCosmetics = (): boolean => !hasObjectStorage() && localDir() !== null;