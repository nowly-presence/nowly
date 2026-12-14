import { expect, it } from "vitest";
import { valuesByName } from "./creator-activity";
import { createPage, createVariable } from "./creator-draft";

it("keeps a turned off option off instead of falling back to its default", () => {
  const variable = createVariable(
    "showCover",
    {
      kind: "option",
      optionId: "a1"
    },
    "true"
  );
  const page = {
    ...createPage("Home"),
    variables: [variable]
  };

  expect(
    valuesByName(page, {
      url: "",
      values: []
    }).showCover
  ).toBe("true");
  expect(
    valuesByName(page, {
      url: "",
      values: [
        {
          variableId: variable.id,
          value: undefined
        }
      ]
    }).showCover
  ).toBeUndefined();
});