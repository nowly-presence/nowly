import { blockReachesLegacyVersions, EXTENSION_BLOCK_MAX_VERSIONS, parseExtensionVersion, type ExtensionStore } from "@nowly/shared/extension-blocks";
import type { AdminBlock, BlockInput } from "@/features/staff/blocks/api";

export type BlockDraft = {
  versions: string;
  below: string;
  store: ExtensionStore | "both";
  english: string;
  note: string;
};

export const EMPTY_DRAFT: BlockDraft = {
  versions: "",
  below: "",
  store: "both",
  english: "",
  note: ""
};

export const draftOf = (block: AdminBlock): BlockDraft => ({
  versions: block.versions.join(", "),
  below: block.below ?? "",
  store: block.store ?? "both",
  english: block.message.en ?? "",
  note: block.note
});

export const splitVersions = (value: string): string[] => [...new Set(value.split(/[\s,;]+/).filter(Boolean))];

export const invalidVersions = (draft: BlockDraft): string[] =>
  [...splitVersions(draft.versions), ...(draft.below.trim() ? [draft.below.trim()] : [])].filter((entry) => parseExtensionVersion(entry) === null);

// Only English is written by hand: the API translates the other languages (an unchanged English text keeps the existing translations).
export const inputOf = (draft: BlockDraft, block: AdminBlock | null): BlockInput => {
  const english = draft.english.trim();
  const unchanged = block !== null && block.message.en === english;

  return {
    versions: splitVersions(draft.versions),
    below: draft.below.trim() || null,
    store: draft.store === "both" ? null : draft.store,
    message: unchanged ? (block.message as Record<string, string>) : { en: english },
    note: draft.note.trim(),
    translate: !unchanged
  };
};

export const isDraftValid = (draft: BlockDraft): boolean => {
  const input = inputOf(draft, null);

  return (
    (input.versions.length > 0 || input.below !== null) &&
    input.versions.length <= EXTENSION_BLOCK_MAX_VERSIONS &&
    invalidVersions(draft).length === 0 &&
    Boolean(input.message.en)
  );
};

export const reachesLegacy = (draft: BlockDraft): boolean => invalidVersions(draft).length === 0 && blockReachesLegacyVersions(inputOf(draft, null));