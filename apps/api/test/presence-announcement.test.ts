import { haloOpacity, warpTile } from "@/features/presence/announcement/card";
import { announcePresence, buildPresenceAnnouncement } from "@/features/presence/presence-announcement";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@nowly/env/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@nowly/env/server")>();
  return {
    ...actual,
    serverEnv: {
      ...actual.serverEnv,
      FRONTEND_URL: "https://nowly.me",
      DISCORD_WEBHOOK_PRESENCE_URL: "https://discord.com/api/webhooks/test/token"
    }
  };
});

const input = {
  slug: "miruro",
  name: "Miruro",
  version: "1.0.1",
  kind: "updated",
  changelog: "Fixed the title.",
  color: "#ff8800"
} as const;

describe("presence announcement", () => {
  afterEach(() => vi.restoreAllMocks());

  it("posts the title, name, changelog and page link", () => {
    const message = buildPresenceAnnouncement(input, true);

    expect(message.content).toBe("-# Presence updated\n## Miruro\nFixed the title.\n[See what changed](https://nowly.me/library/miruro)");
    expect(message.attachments).toEqual([
      {
        id: 0,
        filename: "card.png"
      }
    ]);
    expect(message.allowed_mentions).toEqual({
      parse: []
    });
  });

  it("omits the attachment when the image could not be rendered", () => {
    expect(buildPresenceAnnouncement(input, false)).not.toHaveProperty("attachments");
  });

  it("fades the halo for light accents", () => {
    expect(haloOpacity("#cb1f27")).toBe(0.5);
    expect(haloOpacity("#ffffff")).toBeCloseTo(0.18, 2);
  });

  it("warps the tile into the 3D quad", () => {
    const flat = Buffer.alloc(8 * 8 * 4, 255);
    const out = warpTile(flat, 8, 414);

    expect(out[(200 * 414 + 200) * 4 + 3]).toBe(255);
    expect(out[3]).toBe(0);
  });

  it("swallows a webhook failure", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));

    await expect(announcePresence(input)).resolves.toBeUndefined();
  });
});