import { mkdirSync, rmSync, writeFileSync } from "fs";
import { join, relative } from "path";
import { ZodError } from "zod";
import { assembleCosmetic, findCosmetics } from "./assemble-cosmetic";
import { COSMETICS_DIR } from "./config";

const source = join(COSMETICS_DIR, "src");
const output = join(COSMETICS_DIR, "dist");
const built = new Set<string>();
const failed: string[] = [];

rmSync(output, {
  recursive: true,
  force: true
});
mkdirSync(output, { recursive: true });

for (const folder of findCosmetics(source)) {
  const name = relative(source, folder);
  const pack = await assembleCosmetic(folder).catch((error: unknown) => {
    const reason =
      error instanceof ZodError
        ? error.issues.map(({ path, message }) => `${path.join(".")}: ${message}`).join("; ")
        : String(error);
    console.error(`  ✘ ${name}: ${reason}`);
    failed.push(name);
    return null;
  });

  if (!pack) continue;

  const { id } = pack.manifest;

  if (built.has(id)) throw new Error(`Two cosmetics share the id "${id}"`);

  built.add(id);
  writeFileSync(join(output, `${id}.json`), JSON.stringify(pack));
  console.log(`  ✔ ${id} (${name})`);
}

if (built.size === 0 && failed.length === 0) console.log(`  No cosmetic found in ${source}`);

if (failed.length > 0) process.exit(1);