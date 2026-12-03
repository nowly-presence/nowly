import type { AppEnv } from "@/context";
import { hasDatabase } from "@/db/client";
import { requireSecretOrCapability } from "@/features/admin/admin.middleware";
import { MINUTE_MS, rateLimit } from "@/middleware/rate-limit";
import { jsonBody } from "@/shared/request-body";
import { ExtensionBlockInputSchema, ExtensionBlockQuerySchema, parseExtensionVersion } from "@nowly/shared/extension-blocks";
import { Hono, type Context } from "hono";
import { checkBlocked, createBlock, deleteBlock, listBlocks, setBlockStatus, updateBlock } from "@/features/extension-blocks/extension-blocks.service";

const NOT_BLOCKED = {
  blocked: false,
  message: null
};

export const extensionBlocksRoutes = new Hono<AppEnv>().get(
  "/blocks",
  rateLimit({
    name: "extension-blocks",
    max: 60,
    windowMs: MINUTE_MS
  }),
  async (c) => {
    const query = ExtensionBlockQuerySchema.safeParse(c.req.query());

    if (!query.success) return c.json({ error: "INVALID_QUERY" }, 400);

    c.header("Cache-Control", "public, max-age=60");

    // Fail open: no database or an unreadable version never blocks anyone.
    if (!hasDatabase() || parseExtensionVersion(query.data.version) === null) return c.json(NOT_BLOCKED);

    return c.json(await checkBlocked(query.data.version, query.data.store ?? null));
  }
);

const notFound = (c: Context) => c.json({ error: "NOT_FOUND" }, 404);

const invalid = (
  c: Context,
  error: {
    issues: {
      path: PropertyKey[];
      message: string;
    }[];
  }
) =>
  c.json(
    {
      error: "INVALID_BLOCK",
      issues: error.issues.slice(0, 5).map(({ path, message }) => ({
        path: path.join("."),
        message
      }))
    },
    400
  );

export const extensionBlocksAdminRoutes = new Hono<AppEnv>()
  .use(
    rateLimit({
      name: "extension-blocks-admin",
      max: 120,
      windowMs: MINUTE_MS
    })
  )
  .use(requireSecretOrCapability("manage"))
  .use(async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  })
  .get("/", async (c) => c.json({ blocks: await listBlocks() }))
  .post("/", async (c) => {
    const body = ExtensionBlockInputSchema.safeParse(await jsonBody(c));

    if (!body.success) return invalid(c, body.error);

    const { translate, ...fields } = body.data;
    return c.json({ block: await createBlock(c.get("actor"), fields, translate) }, 201);
  })
  // Full replace of the editable fields (message, versions, below, store, note).
  .patch("/:id", async (c) => {
    const body = ExtensionBlockInputSchema.safeParse(await jsonBody(c));

    if (!body.success) return invalid(c, body.error);

    const { translate, ...fields } = body.data;
    const block = await updateBlock(c.get("actor"), c.req.param("id"), fields, translate);
    return block ? c.json({ block }) : notFound(c);
  })
  .post("/:id/lift", async (c) => {
    const block = await setBlockStatus(c.get("actor"), c.req.param("id"), "lifted");
    return block ? c.json({ block }) : notFound(c);
  })
  .post("/:id/reactivate", async (c) => {
    const block = await setBlockStatus(c.get("actor"), c.req.param("id"), "active");
    return block ? c.json({ block }) : notFound(c);
  })
  .delete("/:id", async (c) => ((await deleteBlock(c.get("actor"), c.req.param("id"))) ? c.json({ ok: true }) : notFound(c)));