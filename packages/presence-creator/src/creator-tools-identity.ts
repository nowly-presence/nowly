import { SUPPORTED_LOCALES } from "@nowly/locales";
import { z } from "zod";
import { addOption, createChoice, createOption, OPTIONS_MAX } from "./creator-options";
import { cleanPresenceName, FEATURE_MAX_LENGTH, FEATURES_MAX, isValidDomain, isValidPresenceName, normalizeDomain, PRESENCE_NAME_MAX_LENGTH } from "./creator-draft";
import { DOMAINS_MAX } from "./creator-schema";
import { defineTool, fail, textFor } from "./creator-tool-kit";
import { DESCRIPTION_MAX_LENGTH, LONG_DESCRIPTION_MAX_LENGTH } from "./creator-validation";

const locale = z.enum(SUPPORTED_LOCALES);
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export const IDENTITY_TOOLS = [
  defineTool({
    name: "set_name",
    group: "identity",
    description: "Sets the presence name shown in the library.",
    input: z.object({ name: z.string().max(PRESENCE_NAME_MAX_LENGTH) }),
    run: (draft, input) => {
      const name = cleanPresenceName(input.name);
      return isValidPresenceName(name)
        ? {
            draft: {
              ...draft,
              name: name.trim()
            },
            summary: name.trim()
          }
        : fail("Invalid name: start with a letter or digit, Latin letters digits spaces and . + ! & ' - only.");
    }
  }),
  defineTool({
    name: "set_color",
    group: "identity",
    description: "Sets the brand colour as a hex value.",
    input: z.object({ color: z.string().regex(HEX_COLOR) }),
    run: (draft, { color }) => ({
      draft: {
        ...draft,
        color: color.toLowerCase()
      },
      summary: color.toLowerCase()
    })
  }),
  defineTool({
    name: "set_category",
    group: "identity",
    description: "Picks the library category.",
    input: z.object({ category: z.enum(["streaming", "music", "video", "social", "gaming", "tools", "ai", "learning", "creator", "other"]) }),
    run: (draft, { category }) => ({
      draft: { ...draft, category },
      summary: category
    })
  }),
  defineTool({
    name: "set_domains",
    group: "identity",
    description: "Replaces the list of domains the presence runs on.",
    input: z.object({ domains: z.array(z.string()).min(1).max(DOMAINS_MAX) }),
    run: (draft, { domains }) => {
      const cleaned = [...new Set(domains.map(normalizeDomain))];
      const invalid = cleaned.find((domain) => !isValidDomain(domain));

      return invalid
        ? fail(`"${invalid}" is not a valid domain.`)
        : {
            draft: {
              ...draft,
              domains: cleaned
            },
            summary: cleaned.join(", ")
          };
    }
  }),
  defineTool({
    name: "set_description",
    group: "identity",
    description: "Sets the short description for one locale.",
    input: z.object({
      locale,
      value: z.string().max(DESCRIPTION_MAX_LENGTH)
    }),
    run: (draft, input) => ({
      draft: {
        ...draft,
        description: textFor(draft, draft.description, input.value, input.locale)
      },
      summary: `${input.locale}, ${input.value.length} characters`
    })
  }),
  defineTool({
    name: "set_long_description",
    group: "identity",
    description: "Sets the long description for one locale.",
    input: z.object({
      locale,
      value: z.string().max(LONG_DESCRIPTION_MAX_LENGTH)
    }),
    run: (draft, input) => ({
      draft: {
        ...draft,
        longDescription: textFor(draft, draft.longDescription, input.value, input.locale)
      },
      summary: `${input.locale}, ${input.value.length} characters`
    })
  }),
  defineTool({
    name: "set_locales",
    group: "identity",
    description:
      "Chooses the base locale, the translated locales and how translation is done. translation 'auto' lets Nowly translate the base locale before publication (locales is ignored). translation 'manual' means the user writes every locale themselves: English is always added. Omit translation to keep the current mode.",
    input: z.object({
      base: locale,
      locales: z.array(locale).max(SUPPORTED_LOCALES.length).default([]),
      translation: z.enum(["auto", "manual"]).optional()
    }),
    run: (draft, { base, locales, translation }) => {
      const mode = translation ?? draft.translationMode;
      const all = [...new Set(mode === "auto" ? [base] : [base, ...locales, ...(translation === "manual" ? ["en-US" as const] : [])])];
      return {
        draft: {
          ...draft,
          baseLocale: base,
          translationMode: mode,
          locales: all
        },
        summary: all.join(", ")
      };
    }
  }),
  defineTool({
    name: "add_feature",
    group: "identity",
    description:
      "Adds a feature: one short line saying what the presence does for the user (for example 'Shows the product you are viewing'). At least one is required, at most five. Without index it adds a new feature in the base locale (or in locale if given). With index (1-based, an existing feature) and locale it writes that feature's text for that locale, to translate it.",
    input: z.object({
      text: z.string().min(1).max(FEATURE_MAX_LENGTH),
      locale: locale.optional(),
      index: z.number().int().min(1).max(FEATURES_MAX).optional()
    }),
    run: (draft, { text, locale: target, index }) => {
      const filled = draft.features.filter((feature) => Object.values(feature).some((value) => value?.trim()));

      const language = target ?? draft.baseLocale;

      if (index !== undefined) {
        const existing = filled[index - 1];
        return existing
          ? {
              draft: {
                ...draft,
                features: filled.map((feature, position) => (position === index - 1 ? { ...feature, [language]: text } : feature))
              },
              summary: `${index}, ${language}: ${text}`
            }
          : fail(`No feature at index ${index}: there are ${filled.length}.`);
      }

      return filled.length >= FEATURES_MAX
        ? fail(`At most ${FEATURES_MAX} features.`)
        : {
            draft: {
              ...draft,
              features: [
                ...filled,
                { [language]: text }
              ]
            },
            summary: text
          };
    }
  }),
  defineTool({
    name: "remove_feature",
    group: "identity",
    description: "Deletes a feature (index from 1).",
    input: z.object({ index: z.number().int().min(1).max(FEATURES_MAX) }),
    run: (draft, { index }) =>
      draft.features[index - 1]
        ? {
            draft: {
              ...draft,
              features: draft.features.filter((_, position) => position !== index - 1)
            },
            summary: String(index)
          }
        : fail(`No feature at index ${index}: there are ${draft.features.length}.`)
  }),
  defineTool({
    name: "set_browsing_fallback",
    group: "pages",
    description: "Turns on or off the generic 'Browsing' presence shown on the domains when no page matches.",
    input: z.object({ enabled: z.boolean() }),
    run: (draft, { enabled }) => ({
      draft: {
        ...draft,
        browsingFallback: enabled
      },
      summary: String(enabled)
    })
  }),
  defineTool({
    name: "set_discord_app_id",
    group: "identity",
    description: "Sets the Discord application id (17 to 20 digits) the presence runs under. Send an empty string to use the default one.",
    input: z.object({ id: z.string().regex(/^(\d{17,20})?$/) }),
    run: (draft, { id }) => ({
      draft: {
        ...draft,
        discordAppId: id || undefined
      },
      summary: id || "default"
    })
  }),
  defineTool({
    name: "add_option",
    group: "identity",
    description:
      "Adds a user option: switch (boolean), input, select or slider. Its name becomes a variable usable as {name}. Only for a real purpose, such as a switch to show or hide personal data (profile names, avatars) or when the user asks for one.",
    input: z.object({
      name: z.string().min(1),
      type: z.enum(["boolean", "input", "select", "slider"]),
      label: z.string().max(64).optional(),
      defaultValue: z.string().max(32).optional(),
      choices: z
        .array(
          z.object({
            value: z.string().min(1).max(32),
            label: z.string().max(64)
          })
        )
        .max(10)
        .optional(),
      min: z.number().optional(),
      max: z.number().optional(),
      step: z.number().positive().optional()
    }),
    run: (draft, input) => {
      if (draft.options.length >= OPTIONS_MAX) return fail(`At most ${OPTIONS_MAX} options.`);

      const base = createOption(input.type);
      const added = addOption(draft, {
        ...base,
        name: input.name,
        label: input.label ? textFor(draft, {}, input.label) : {},
        defaultValue: input.defaultValue ?? base.defaultValue,
        choices:
          input.choices?.map((choice) => ({
            ...createChoice(),
            value: choice.value,
            label: textFor(draft, {}, choice.label)
          })) ?? base.choices,
        min: input.min ?? base.min,
        max: input.max ?? base.max,
        step: input.step ?? base.step
      });

      return {
        draft: added.draft,
        summary: `${added.option.name} (${input.type})`
      };
    }
  })
];