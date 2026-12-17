import { hasDeviceAccess, invalidDeviceToken } from "@/features/device/device-token";
import { HOUR_MS, rateLimit } from "@/middleware/rate-limit";
import { Hono, type Context } from "hono";
import { isCommunityMember, isDiscordId } from "./discord-community.service";

const deviceKey = (c: Context): string => (c.req.param("deviceId") ?? "").trim();

const MEMBER_RATE_LIMIT = rateLimit({
  name: "discord-member",
  max: 10,
  windowMs: HOUR_MS,
  key: deviceKey
});

export const discordCommunityRoutes = new Hono().get("/:deviceId/discord-member/:discordId", MEMBER_RATE_LIMIT, async (c) => {
  const deviceId = deviceKey(c);

  if (!hasDeviceAccess(c, deviceId)) return invalidDeviceToken(c);

  const discordId = c.req.param("discordId").trim();

  if (!isDiscordId(discordId)) return c.json({ error: "INVALID_DISCORD_ID" }, 400);

  return c.json({ member: await isCommunityMember(discordId) });
});