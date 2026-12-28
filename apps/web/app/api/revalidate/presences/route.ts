import { PRESENCE_CATALOG_TAG } from "@/lib/presence-api";
import { revalidatePath, revalidateTag } from "next/cache";
import { createHash, timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";

const digest = (value: string): Buffer => createHash("sha256").update(value, "utf8").digest();

const authorized = (request: Request, secret: string): boolean => {
  const header = request.headers.get("authorization") ?? "";
  return timingSafeEqual(digest(header), digest(`Bearer ${secret}`));
};

export const POST = (request: Request) => {
  const secret = process.env.PRESENCE_REVALIDATE_SECRET?.trim();

  if (!secret) return Response.json({ error: "REVALIDATE_SECRET_MISSING" }, { status: 500 });
  if (!authorized(request, secret)) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });

  revalidateTag(PRESENCE_CATALOG_TAG, { expire: 0 });
  revalidatePath("/[locale]/library", "page");
  revalidatePath("/[locale]/library/[slug]", "page");
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");

  return Response.json({ revalidated: true });
};