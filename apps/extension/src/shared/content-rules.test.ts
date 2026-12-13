import { describe, expect, it } from "vitest";
import { contentRefusal, parseHostList } from "@nowly/shared/content-rules";
import { NOWLY_DISCORD_APP_ID } from "@nowly/shared/discord-app";

const OFFICIAL = "111111111111111111";
const OWN = "222222222222222222";
const adultHosts = parseHostList("# list\n0.0.0.0 0.0.0.0\n0.0.0.0 adult.example\n");
const maliciousHosts = parseHostList("0.0.0.0 virus.example\n");
const officialApps = new Map([[OFFICIAL, "bank"]]);

const check = (discordAppId: string | undefined, domains: string[], updatedSlug?: string) =>
  contentRefusal({ discordAppId, domains, updatedSlug, officialApps, adultHosts, maliciousHosts });

describe("content rules", () => {
  it("lets an adult site run only under the user's own Discord application", () => {
    expect(check(undefined, ["adult.example"])).toBe("ADULT_SITE");
    expect(check(NOWLY_DISCORD_APP_ID, ["www.adult.example"])).toBe("ADULT_SITE");
    expect(check(OWN, ["adult.example"])).toBeNull();
    expect(check(undefined, ["other.example"])).toBeNull();
  });

  it("refuses a malicious site even under the user's own application", () => {
    expect(check(OWN, ["cdn.virus.example"])).toBe("MALICIOUS_SITE");
    expect(check(OFFICIAL, ["virus.example"], "bank")).toBe("MALICIOUS_SITE");
  });

  it("reserves official applications except for the presence being updated", () => {
    expect(check(OFFICIAL, ["other.example"])).toBe("DISCORD_APP_RESERVED");
    expect(check(OFFICIAL, ["other.example"], "bank")).toBeNull();
    expect(check(OFFICIAL, ["other.example"], "shop")).toBe("DISCORD_APP_RESERVED");
    expect(check(OFFICIAL, ["adult.example"], "bank")).toBe("ADULT_SITE");
  });
});