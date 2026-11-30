import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { generateManifest } from "../../scripts/generate-manifest";

const manifestOf = (browser: "chrome" | "firefox") => {
  const dir = mkdtempSync(join(tmpdir(), "nowly-manifest-"));
  generateManifest(browser, "stable", "0.0.0", dir);
  return JSON.parse(readFileSync(join(dir, "manifest.json"), "utf-8"));
};

describe("cosmetic sandbox in the manifest", () => {
  it("declares the isolated page on Chrome", () => {
    const manifest = manifestOf("chrome");
    expect(manifest.sandbox).toEqual({
      pages: ["sandbox/index.html"]
    });
    expect(manifest.content_security_policy).toEqual({
      extension_pages: "script-src 'self'; object-src 'self'; frame-src 'self'",
      sandbox: "sandbox allow-scripts; default-src 'none'; script-src 'self' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'"
    });
  });

  it("declares the same isolated page on Firefox and keeps its default upgrade of insecure requests", () => {
    const manifest = manifestOf("firefox");
    expect(manifest.sandbox).toEqual({
      pages: ["sandbox/index.html"]
    });
    expect(manifest.content_security_policy).toEqual({
      extension_pages: "script-src 'self'; object-src 'self'; frame-src 'self'; upgrade-insecure-requests",
      sandbox: "sandbox allow-scripts; default-src 'none'; script-src 'self' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'"
    });
  });
});