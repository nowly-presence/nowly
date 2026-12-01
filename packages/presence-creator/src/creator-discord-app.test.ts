import { describe, expect, it } from "vitest";
import { diffDefinitions } from "./creator-diff";
import { creatorDefinition } from "./creator-export";
import { buildMetadata } from "./creator-files";
import { sampleCreatorDraft } from "./creator-fixtures";
import { parseCreatorDefinition } from "./creator-schema";
import { validateDraft } from "./creator-validation";

const APP = "1076862546658738236";
const sample = sampleCreatorDraft();

const draft = (discordAppId?: string) => ({ ...sample, discordAppId });

const definition = (discordAppId?: string) => creatorDefinition(draft(discordAppId));

describe("Discord application of a creator presence", () => {
  it("is optional in a definition and refused when it is not an application ID", () => {
    expect(parseCreatorDefinition(definition())).not.toBeNull();
    expect(parseCreatorDefinition(definition(APP))?.discordAppId).toBe(APP);

    for (const value of ["", "123", "abcdefghijklmnopqr"]) expect(parseCreatorDefinition(definition(value))).toBeNull();
  });

  it("reaches metadata.json only when set", () => {
    expect(buildMetadata(draft(APP))).toMatchObject({ discordAppId: APP });
    expect(buildMetadata(draft())).not.toHaveProperty("discordAppId");
  });

  it("is listed in the changes a reviewer reads", () => {
    expect(diffDefinitions(definition(), definition(APP))).toEqual([
      {
        field: "discordAppId",
        kind: "changed"
      }
    ]);
    expect(diffDefinitions(definition(APP), definition(APP))).toEqual([]);
  });

  it("is reported on the identity step while invalid", () => {
    const issues = (value?: string) => validateDraft(draft(value)).filter((issue) => issue.code === "discordAppIdInvalid");

    expect(issues("123")).toEqual([
      {
        step: "identity",
        code: "discordAppIdInvalid"
      }
    ]);
    expect(issues(APP)).toEqual([]);
    expect(issues()).toEqual([]);
  });
});