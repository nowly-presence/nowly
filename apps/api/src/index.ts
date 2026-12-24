import { createApp } from "@/app";
import { hasDatabase } from "@/db/client";
import { startAnnouncementTranslations } from "@/features/announcements/announcements.job";
import { startPresenceAnnouncements } from "@/features/presence/announcement/queue";
import { serve } from "@hono/node-server";
import { serverEnv } from "@nowly/env/server";

const HOST = "0.0.0.0";

serve(
  {
    fetch: createApp({ logRequests: true }).fetch,
    port: serverEnv.PORT,
    hostname: HOST
  },
  (info) => {
    console.log(`API running on port ${info.port}`);

    if (hasDatabase()) {
      startAnnouncementTranslations();
      startPresenceAnnouncements();
    }
  }
);