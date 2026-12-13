import { describe, expect, it } from "vitest";
import { nameFromHost } from "@/shared/creator/creator-seed";

describe("creator seed", () => {
  it("names a site from its host", () => {
    expect(nameFromHost("netflix.com")).toBe("Netflix");
    expect(nameFromHost("app.plex.tv")).toBe("Plex");
    expect(nameFromHost("bbc.co.uk")).toBe("Bbc");
    expect(nameFromHost("localhost")).toBe("Localhost");
  });
});