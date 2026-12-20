import { AI_CATALOG, AI_TOOL_GROUPS, type AiToolEntry, type AiToolGroup } from "@/shared/builder/catalog";

export { AI_TOOL_GROUPS };

export type { AiToolGroup };

export type AiTool = AiToolEntry;

export const AI_TOOLS: AiTool[] = AI_CATALOG;

type SchemaProperty = {
  type?: string;
  default?: unknown;
  enum?: unknown[];
  items?: SchemaProperty;
  properties?: Record<string, SchemaProperty>;
  anyOf?: SchemaProperty[];
  oneOf?: SchemaProperty[];
  required?: string[];
};

const EXAMPLE_TEXT = "text";

const exampleOf = (property: SchemaProperty, depth = 0): unknown => {
  if (property.default !== undefined) return property.default;

  if (property.enum?.length) return property.enum[0];

  const variant = property.oneOf?.[0] ?? property.anyOf?.[0];

  if (variant) return exampleOf(variant, depth);

  switch (property.type) {
    case "string":
      return EXAMPLE_TEXT;
    case "number":
    case "integer":
      return 0;
    case "boolean":
      return false;
    case "array":
      return depth < 2 && property.items ? [exampleOf(property.items, depth + 1)] : [];
    case "object":
      return depth < 2 ? requiredExample(property, depth + 1) : {};
    default:
      return null;
  }
};

const requiredExample = (schema: SchemaProperty, depth: number): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(schema.properties ?? {})
      .filter(([key]) => schema.required?.includes(key) ?? true)
      .map(([key, property]) => [
        key,
        exampleOf(property, depth)
      ])
  );

export const toolExample = (entry: AiTool): string =>
  JSON.stringify(
    {
      tool: entry.name,
      input: requiredExample(entry.schema as SchemaProperty, 0)
    },
    null,
    2
  );