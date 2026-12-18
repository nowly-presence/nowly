import type { CosmeticItem } from "@nowly/shared/cosmetic-offers";
import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";

export const VARIANT_DEMO_ID = "variant-demo";

const VARIANT_DEMO_CSS = ':root{--primary:#3b6fd4}:root.dark{--primary:#7ea2f0}[data-cosmetic="header"]{border-bottom:3px solid var(--primary)}';

export const buildVariantDemoPackage = (): CosmeticPackage => ({
  manifest: {
    id: VARIANT_DEMO_ID,
    type: "cosmetic",
    slot: "theme",
    library: 1,
    layer: "front",
    order: 500,
    variables: ["--primary"],
    variants: [
      {
        id: "rose",
        name: {
          en: "Rose",
          fr: "Rose"
        },
        color: "#e0527a",
        variables: { "--primary": "#e0527a" }
      },
      {
        id: "mint",
        name: {
          en: "Mint",
          fr: "Menthe"
        },
        color: "#2fa37a",
        variables: { "--primary": "#2fa37a" }
      },
      {
        id: "amber",
        name: {
          en: "Amber",
          fr: "Ambre"
        },
        color: "#e0a030",
        variables: { "--primary": "#e0a030" }
      }
    ]
  },
  files: { "style.css": VARIANT_DEMO_CSS }
});

const readableId = (id: string): string =>
  id
    .replace(/^theme-/, "")
    .replace(/-/g, " ")
    .replace(/^./, (letter) => letter.toUpperCase());

export const buildMockOwnedItem = (pack: CosmeticPackage): CosmeticItem => ({
  id: pack.manifest.id,
  slug: pack.manifest.id,
  slot: pack.manifest.slot ?? null,
  type: pack.manifest.type,
  legendary: false,
  rarity: "common",
  name: { en: pack.manifest.id === VARIANT_DEMO_ID ? "Paint pot" : readableId(pack.manifest.id) },
  description: {},
  version: 1,
  package: {
    url: "https://example.test/package.json",
    sha256: "mock",
    size: 0,
    signature: "mock",
    signedAt: "2026-12-01T00:00:00Z"
  }
});

const MOCK_RARITIES = ["common", "rare", "epic", "legendary", "mythic", "exclusive"] as const;

export const buildMockLocker = (packs: CosmeticPackage[]) => ({
  owned: packs.map((pack, index) => ({
    key: `mock-${pack.manifest.id}`,
    item: {
      ...buildMockOwnedItem(pack),
      rarity: MOCK_RARITIES[index % MOCK_RARITIES.length]
    },
    receipt: null,
    claimedAt: "2026-12-01T00:00:00Z"
  })),
  seen: packs.map((pack) => `mock-${pack.manifest.id}`)
});