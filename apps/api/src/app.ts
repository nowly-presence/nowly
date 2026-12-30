import type { AppEnv } from "@/context";
import { accountRoutes } from "@/features/account/account.routes";
import { adminRoutes } from "@/features/admin/admin.routes";
import { activitySharingRoutes } from "@/features/activity-sharing/activity-sharing.routes";
import { createAnnouncementsRoutes } from "@/features/announcements/announcements.routes";
import { assetsRoutes } from "@/features/assets/assets.routes";
import { getAuth } from "@/features/auth/better-auth";
import { contactRoutes } from "@/features/contact/contact.routes";
import { extensionBlocksAdminRoutes, extensionBlocksRoutes } from "@/features/extension-blocks/extension-blocks.routes";
import { statsAdminRoutes } from "@/features/stats/stats.routes";
import { featureFlagsAdminRoutes, featureFlagsRoutes } from "@/features/feature-flags/feature-flags.routes";
import { cosmeticsAdminRoutes, cosmeticsRoutes } from "@/features/cosmetics/cosmetics.routes";
import { redeemCodesAdminRoutes, redeemRoutes } from "@/features/redeem-codes/redeem-codes.routes";
import { customAssetsCronRoutes, customAssetsRoutes } from "@/features/custom-assets/custom-assets.routes";
import { deviceRoutes } from "@/features/device/device.routes";
import { discordCommunityRoutes } from "@/features/discord-community/discord-community.routes";
import { mcpRelayRoutes } from "@/features/mcp-relay/routes";
import { notificationRoutes } from "@/features/notifications/notifications.routes";
import { imageProxyRoutes } from "@/features/image-proxy/image-proxy.routes";
import { publicProfileRoutes } from "@/features/public-profile/public-profile.routes";
import { presenceAnnouncementRoutes } from "@/features/presence/announcement/routes";
import { presenceRoutes } from "@/features/presence/presence.routes";
import { presenceReportRoutes } from "@/features/presence-reports/presence-reports.routes";
import { safetyRoutes } from "@/features/safety/safety.routes";
import { presenceSubmissionRoutes } from "@/features/presence-submissions/presence-submissions.routes";
import { presencePullsRoutes } from "@/features/presence-pulls/presence-pulls.routes";
import { creatorDraftRoutes } from "@/features/creator-drafts/creator-drafts.routes";
import { securityRoutes } from "@/features/security/security.routes";
import { statusRoutes } from "@/features/status/status.routes";
import { syncRoutes } from "@/features/sync/sync.routes";
import { createTelemetryRoutes } from "@/features/telemetry/telemetry.routes";
import { corsMiddleware } from "@/middleware/cors";
import { defaultBodyLimit } from "@/middleware/body-limit";
import { MINUTE_MS, rateLimit } from "@/middleware/rate-limit";
import { handleError, handleNotFound } from "@/shared/error-handler";
import { AUTH_BASE_PATH } from "@nowly/auth/server";
import { Hono } from "hono";
import { logger } from "hono/logger";

const GLOBAL_RATE_LIMIT = 100;

type AppOptions = {
  logRequests?: boolean;
};

export const createApp = ({ logRequests = false }: AppOptions = {}) => {
  const app = new Hono<AppEnv>();

  if (logRequests) app.use(logger());

  app.use(corsMiddleware);
  app.use(
    rateLimit({
      name: "global",
      max: GLOBAL_RATE_LIMIT,
      windowMs: MINUTE_MS
    })
  );
  app.use(defaultBodyLimit);

  app.onError(handleError);
  app.notFound(handleNotFound);

  app.get("/health", (c) =>
    c.json({
      ok: true,
      service: "nowly-api",
      checkedAt: new Date().toISOString()
    })
  );
  app.get("/robots.txt", (c) => c.text("User-agent: *\nDisallow: /\n"));
  app.on(["GET", "POST"], `${AUTH_BASE_PATH}/*`, (c) => getAuth().handler(c.req.raw));

  app.route("/mcp", mcpRelayRoutes);
  app.route("/telemetry", createTelemetryRoutes());
  app.route("/contact", contactRoutes);
  app.route("/devices", deviceRoutes);
  app.route("/devices", customAssetsRoutes);
  app.route("/devices", discordCommunityRoutes);
  app.route("/", customAssetsCronRoutes);
  app.route("/", accountRoutes);
  app.route("/", publicProfileRoutes);
  app.route("/", activitySharingRoutes);
  app.route("/announcements", createAnnouncementsRoutes());
  app.route("/sync", syncRoutes);
  app.route("/", statusRoutes);
  app.route("/", imageProxyRoutes);
  app.route("/presences", assetsRoutes);
  app.route("/presences", presenceRoutes);
  app.route("/security", securityRoutes);
  app.route("/safety", safetyRoutes);
  app.route("/cosmetics", cosmeticsRoutes);
  app.route("/cosmetics", redeemRoutes);
  app.route("/admin/cosmetics", cosmeticsAdminRoutes);
  app.route("/admin/redeem-codes", redeemCodesAdminRoutes);
  app.route("/extension", extensionBlocksRoutes);
  app.route("/extension", featureFlagsRoutes);
  app.route("/admin/extension-blocks", extensionBlocksAdminRoutes);
  app.route("/admin/feature-flags", featureFlagsAdminRoutes);
  app.route("/admin/stats", statsAdminRoutes);
  app.route("/admin/notifications", notificationRoutes);
  app.route("/admin", adminRoutes);
  app.route("/", presenceSubmissionRoutes);
  app.route("/", presencePullsRoutes);
  app.route("/presence-announcements", presenceAnnouncementRoutes);
  app.route("/", presenceReportRoutes);
  app.route("/", creatorDraftRoutes);

  return app;
};