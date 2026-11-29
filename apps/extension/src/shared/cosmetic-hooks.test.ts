import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { COSMETIC_HOOKS } from "@nowly/shared/cosmetic-packages";

const SOURCES = join(dirname(fileURLToPath(import.meta.url)), "..");

const PLACES = {
  header: ["features/layout/header.tsx"],
  logo: ["components/shared/wordmark.tsx"],
  dock: ["features/layout/dock.tsx"],
  card: ["ui/card.tsx", "components/shared/screen.tsx"],
  artwork: ["components/shared/live-activity-card.tsx"],
  switch: ["ui/switch.tsx"],
  button: ["ui/button.tsx"],
  "stage-back": ["features/cosmetic-stage/stage-frame.tsx"],
  calendar: ["features/advent/advent-view.tsx"]
} as const;

describe("cosmetic hooks", () => {
  it.each(COSMETIC_HOOKS)("keeps the %s hook that packages rely on", (hook) => {
    for (const file of PLACES[hook])
      expect(readFileSync(join(SOURCES, file), "utf-8"), `${hook} in ${file}`).toContain(hook === "stage-back" ? '"stage-back"' : `data-cosmetic="${hook}"`);
  });
});