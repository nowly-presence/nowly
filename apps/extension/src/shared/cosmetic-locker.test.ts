import { describe, expect, it } from "vitest";
import { cosmeticPackageSchema } from "@nowly/shared/cosmetic-packages";
import { addOwned, mergeServerLocker, openedKeys, ownedItems, parseLocker, receiptsOf, textIn, toggleEquipped } from "@/shared/cosmetic-locker";

const item = (slug: string, version = 1) => ({
  id: `id-${slug}`,
  slug,
  type: "cosmetic",
  slot: "theme",
  legendary: false,
  name: { en: slug },
  description: {},
  version,
  package: {
    url: "https://cdn.nowly.me/cosmetics/x/package.json",
    sha256: "h",
    size: 1,
    signature: "s",
    signedAt: "t"
  }
});

const pack = (id: string, slot: string) =>
  cosmeticPackageSchema.parse({
    manifest: {
      id,
      type: "cosmetic",
      slot,
      library: 1
    },
    files: {}
  });

describe("cosmetic locker", () => {
  it("drops malformed entries", () => {
    expect(
      parseLocker({
        owned: [
          { key: "a" },
          {
            key: "b",
            item: item("b"),
            claimedAt: "t",
            receipt: 4
          }
        ],
        seen: [1, "b"]
      })
    ).toEqual({
      owned: [
        {
          key: "b",
          item: item("b"),
          claimedAt: "t",
          receipt: null
        }
      ],
      seen: ["b"]
    });
  });

  it("keeps a local receipt when the server confirms the claim and lists each item once", () => {
    const local = addOwned(parseLocker(undefined), {
      key: "avent-2026-01",
      item: item("aurora"),
      receipt: "r1",
      claimedAt: "t"
    });
    const merged = mergeServerLocker(local, [
      {
        key: "avent-2026-01",
        item: item("aurora", 2),
        claimedAt: "t"
      },
      {
        key: "gift",
        item: item("aurora"),
        claimedAt: "t"
      }
    ]);
    expect(receiptsOf(merged)).toEqual(["r1"]);
    expect(ownedItems(merged).map(({ version }) => version)).toEqual([2]);
    expect([...openedKeys(merged)]).toEqual(["avent-2026-01", "gift"]);
  });

  it("allows one theme at a time and stacks the rest", () => {
    const packages = {
      a: pack("a", "theme"),
      b: pack("b", "theme"),
      c: pack("c", "companion")
    };
    expect(toggleEquipped(toggleEquipped(toggleEquipped([], "a", packages), "c", packages), "b", packages)).toEqual(["c", "b"]);
    expect(toggleEquipped(["c"], "c", packages)).toEqual([]);
  });

  it("falls back to English", () => {
    expect(
      textIn(
        {
          en: "Bat",
          fr: "Chauve-souris"
        },
        "fr"
      )
    ).toBe("Chauve-souris");
    expect(textIn({ en: "Bat" }, "ja")).toBe("Bat");
  });
});