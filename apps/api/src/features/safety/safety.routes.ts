import type { AppEnv } from "@/context";
import { Hono } from "hono";
import { getHostList, isHostListName } from "./host-lists";

export const safetyRoutes = new Hono<AppEnv>().get("/hosts/:list", async (c) => {
  const name = c.req.param("list");

  if (!isHostListName(name)) return c.json({ error: "NOT_FOUND" }, 404);

  const hosts = await getHostList(name);

  if (!hosts.size) return c.json({ error: "LIST_UNAVAILABLE" }, 503);

  c.header("Cache-Control", "public, max-age=86400");
  return c.text([...hosts].join("\n"));
});