import { join } from "path";
import { assembleCosmetic, findCosmetics } from "./assemble-cosmetic";
import { COSMETICS_DIR } from "./config";
import { readCosmeticSource, releaseSchema } from "./cosmetic-source";

const api = process.env.NOWLY_API?.replace(/\/$/, "");
const secret = process.env.NOWLY_API_SECRET;
const wanted = process.argv.slice(2);

if (!api || !secret) throw new Error("Set NOWLY_API (for example https://api.nowly.me) and NOWLY_API_SECRET (the API_SECRET_KEY of that API).");

if (wanted.length === 0) throw new Error("Name the cosmetics to publish: pnpm cosmetic publish dragon theme-retro, or all.");

const call = async (method: string, path: string, body: unknown) => {
  const response = await fetch(`${api}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${secret}`
    },
    body: JSON.stringify(body)
  });

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) throw new Error(`${method} ${path} failed (${response.status}): ${JSON.stringify(data)}`);

  return data as Record<string, unknown>;
};

let failures = 0;

for (const folder of findCosmetics(join(COSMETICS_DIR, "src"))) {
  const { manifest, release: raw } = readCosmeticSource(folder);
  const id = String(manifest.id);

  if (id.endsWith("-demo") || (!wanted.includes("all") && !wanted.includes(id))) continue;

  try {
    const release = releaseSchema.parse(raw);
    const pack = await assembleCosmetic(folder);

    const translate = Object.keys(release.name).length === 1;
    const { item } = (await call("POST", "/admin/cosmetics/items", {
      package: pack,
      name: release.name.en,
      description: release.description.en ?? "",
      ...(translate ? {} : { names: release.name, descriptions: release.description }),
      legendary: release.legendary,
      ...(release.rarity ? { rarity: release.rarity } : {}),
      translate
    })) as {
      item: {
        id: string;
        version: number;
      };
    };

    if (release.offers.length > 0) await call("PUT", "/admin/cosmetics/offers", {
      offers: release.offers.map((offer) => ({
        ...offer,
        itemId: item.id,
        note: ""
      }))
    });

    console.log(
      `  ✔ ${id} v${item.version}${release.offers.length ? `, ${release.offers.map(({ key, status }) => `${key} (${status})`).join(", ")}` : ", no offer"}`
    );
  } catch (error) {
    failures += 1;
    console.error(`  ✗ ${id}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

if (failures > 0) process.exitCode = 1;