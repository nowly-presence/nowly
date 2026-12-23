import { haloOpacity, paletteFor, warpTile } from "@/features/presence/announcement/card";
import { buildPresenceAnnouncement, postPresenceAnnouncement } from "@/features/presence/presence-announcement";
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
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("posts the title, name, changelog and page link", () => {
    const message = buildPresenceAnnouncement(input, true);

    expect(message.content).toBe(
      "-# Presence updated // <@&1584170736711639102>\n## Miruro\nFixed the title.\n[See what changed](<https://nowly.me/library/miruro>)"
    );
    expect(message.attachments).toEqual([
      {
        id: 0,
        filename: "card.png"
      }
    ]);
    expect(message.allowed_mentions).toEqual({
      parse: [],
      roles: ["1584170736711639102"]
    });
  });

  it("mentions a Discord member, shows the plain name otherwise, else links GitHub without embed", () => {
    const content = (author: object) => buildPresenceAnnouncement({ ...input, author }, false).content;

    expect(
      content({
        name: "wintr",
        discord: "572564345565872128",
        inServer: true
      })
    ).toContain("## Miruro\n-# By <@572564345565872128>\n");
    expect(
      content({
        name: "wintr",
        discord: "572564345565872128",
        github: "wintr",
        inServer: false
      })
    ).toContain("-# By wintr\n");
    expect(
      content({
        name: "wintr",
        github: "wintr"
      })
    ).toContain("-# By [wintr](<https://github.com/wintr>)");
    expect(content({ github: "wintr" })).toContain("-# By [wintr](<https://github.com/wintr>)");
    expect(
      content({
        discord: "x",
        github: "a/b"
      })
    ).not.toContain("By");
  });

  it("omits the attachment when the image could not be rendered", () => {
    expect(buildPresenceAnnouncement(input, false)).not.toHaveProperty("attachments");
  });

  it("fades the halo for light accents", () => {
    expect(haloOpacity("#cb1f27")).toBe(0.5);
    expect(haloOpacity("#ffffff")).toBeCloseTo(0.18, 2);
  });

  it("uses a light background for dark accents and the dark one for light accents", () => {
    expect(paletteFor("#1f1118").background).toBe("#EEF5FC");
    expect(paletteFor("#5e3f52").background).toBe("#EEF5FC");
    expect(paletteFor("#cb1f27").background).toBe("#EEF5FC");
    expect(paletteFor("#4287f5").background).toBe("#07080C");
    expect(paletteFor("#f5429c").background).toBe("#07080C");
    expect(paletteFor("#f2edf0").background).toBe("#07080C");
  });

  it("warps the tile into the 3D quad", () => {
    const flat = Buffer.alloc(8 * 8 * 4, 255);
    const out = warpTile(flat, 8, 414);

    expect(out[(200 * 414 + 200) * 4 + 3]).toBe(255);
    expect(out[3]).toBe(0);
  });

  it("rejects when the webhook fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));

    await expect(postPresenceAnnouncement(input)).rejects.toThrow("down");
  });
});