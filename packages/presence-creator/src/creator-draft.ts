import { isCatchAllPage } from "./creator-activity";
import type { LocaleString as LongLocale } from "@nowly/locales";
import type { CreatorDefinition } from "./creator-schema";
import type { CreatorAssets, CreatorButton, CreatorDraft, CreatorFolder, CreatorLink, CreatorPage, CreatorSource, CreatorVariable, LocalizedText } from "./creator-types";

export const CREATOR_DEFAULT_COLOR = "#0891b2";
const IDENTIFIER_MAX_LENGTH = 32;
export const FEATURES_MAX = 5;
export const FEATURE_MAX_LENGTH = 80;
export const BUTTONS_MAX = 2;
export const EXTRA_PATHS_MAX = 9;
export const PRESENCE_NAME_MAX_LENGTH = 40;
export const FOLDERS_MAX = 20;
export const FOLDER_NAME_MAX_LENGTH = 40;

export const creatorId = (): string => crypto.randomUUID().slice(0, 8);

export const createDraft = (baseLocale: LongLocale, domain?: string, now = Date.now()): CreatorDraft => ({
  id: creatorId(),
  createdAt: now,
  updatedAt: now,
  step: "identity",
  assets: { thumbnailRightsConfirmed: false },
  name: "",
  domains: domain ? [domain] : [],
  color: CREATOR_DEFAULT_COLOR,
  category: "other",
  baseLocale,
  translationMode: "auto",
  locales: [baseLocale],
  description: {},
  longDescription: {},
  features: [{}],
  options: [],
  folders: [],
  pages: [],
  browsingFallback: false,
  author: { name: "" }
});

export const createPage = (name: string, path = ""): CreatorPage => ({
  id: creatorId(),
  name,
  match: {
    mode: "startsWith",
    path,
    extraPaths: []
  },
  activityType: "watching",
  variables: [],
  details: {},
  state: {},
  largeImage: { kind: "logo" },
  timestamps: "elapsed",
  buttons: [],
  conditions: []
});

export const isBlankPage = (page: CreatorPage): boolean => {
  const blank = {
    ...createPage(page.name),
    id: page.id,
    folderId: page.folderId
  };
  return JSON.stringify({ ...blank, ...page }) === JSON.stringify(blank);
};

export const createButton = (): CreatorButton => ({
  id: creatorId(),
  label: {},
  link: { kind: "page" }
});

type LegacyButton = {
  enabled?: boolean;
  label?: LocalizedText;
  link?: CreatorLink;
};

const upgradeButtons = (buttons: CreatorButton[] | undefined, legacy: LegacyButton | undefined): CreatorButton[] => {
  if (Array.isArray(buttons)) {
    return buttons.slice(0, BUTTONS_MAX).map((button) => ({
      ...button,
      link: button.link ?? { kind: "page" }
    }));
  }

  return legacy?.enabled
    ? [
        {
          id: creatorId(),
          label: legacy.label ?? {},
          link: legacy.link ?? { kind: "page" }
        }
      ]
    : [];
};

const normalizePage = (page: CreatorPage & {
  button?: LegacyButton;
}): CreatorPage => {
  const { button, ...rest } = page;
  return {
    ...rest,
    match: {
      ...page.match,
      extraPaths: Array.isArray(page.match.extraPaths) ? page.match.extraPaths : []
    },
    timestamps: page.timestamps === "media" ? "media" : "elapsed",
    buttons: upgradeButtons(page.buttons, button),
    conditions: Array.isArray(page.conditions)
      ? page.conditions.map((condition) => ({
          ...condition,
          extraChecks: Array.isArray(condition.extraChecks) ? condition.extraChecks : [],
          join: condition.join === "or" ? "or" : "and"
        }))
      : []
  };
};

export const createFolder = (name: string): CreatorFolder => ({
  id: creatorId(),
  name
});

type PageTree = Pick<CreatorDraft, "pages" | "folders">;

export const arrangePages = (pages: CreatorPage[], folders: CreatorFolder[]): CreatorPage[] => {
  const known = new Set(folders.map((folder) => folder.id));
  const owned = pages.map((page) => (page.folderId && known.has(page.folderId) ? page : { ...page, folderId: undefined }));

  const loose = owned.filter((page) => !page.folderId);

  return [
    ...loose.filter((page) => !isCatchAllPage(page)),
    ...folders.flatMap((folder) => owned.filter((page) => page.folderId === folder.id)),
    ...loose.filter(isCatchAllPage)
  ];
};

export const movePageToFolder = (pages: CreatorPage[], folders: CreatorFolder[], id: string, folderId: string | undefined): CreatorPage[] => {
  const page = pages.find((entry) => entry.id === id);

  if (!page) return pages;

  return arrangePages(
    [
      ...pages.filter((entry) => entry.id !== id),
      { ...page, folderId }
    ],
    folders
  );
};

export type PageSegment = {
  folder: CreatorFolder | null;
  pages: CreatorPage[];
};

export const pageSegments = (draft: PageTree): PageSegment[] => {
  const pages = arrangePages(draft.pages, draft.folders);
  const loose = pages.filter((page) => !page.folderId);

  return [
    ...(loose.length > 0
      ? [
          {
            folder: null,
            pages: loose
          }
        ]
      : []),
    ...draft.folders.map((folder) => ({
      folder,
      pages: pages.filter((page) => page.folderId === folder.id)
    }))
  ];
};

export type PageTreeRef = {
  kind: "page" | "folder";
  id: string;
};

export type PageDropPlace = "before" | "after" | "into";

const insertBeside = <
  T extends {
    id: string;
  }
>(items: T[], item: T, targetId: string, place: PageDropPlace): T[] => {
  const rest = items.filter((entry) => entry.id !== item.id);

  const at = rest.findIndex((entry) => entry.id === targetId) + (place === "before" ? 0 : 1);

  return [...rest.slice(0, at), item, ...rest.slice(at)];
};

export const moveInPageTree = (draft: PageTree, dragged: PageTreeRef, target: PageTreeRef, place: PageDropPlace): PageTree => {
  const unchanged = {
    pages: draft.pages,
    folders: draft.folders
  };

  if (dragged.kind === target.kind && dragged.id === target.id) return unchanged;

  if (dragged.kind === "folder") {
    const folder = draft.folders.find((entry) => entry.id === dragged.id);

    if (!folder || target.kind !== "folder") return unchanged;

    const folders = insertBeside(draft.folders, folder, target.id, place);
    return {
      pages: arrangePages(draft.pages, folders),
      folders
    };
  }

  const page = draft.pages.find((entry) => entry.id === dragged.id);

  if (!page) return unchanged;

  if (target.kind === "folder") return {
    pages: movePageToFolder(draft.pages, draft.folders, page.id, target.id),
    folders: draft.folders
  };

  const sibling = draft.pages.find((entry) => entry.id === target.id);

  if (!sibling) return unchanged;

  return {
    pages: arrangePages(
      insertBeside(
        draft.pages,
        {
          ...page,
          folderId: sibling.folderId
        },
        sibling.id,
        place
      ),
      draft.folders
    ),
    folders: draft.folders
  };
};

export const normalizeDraft = (draft: CreatorDraft): CreatorDraft => {
  const folders = Array.isArray(draft.folders) ? draft.folders : [];
  return {
    ...draft,
    name: cleanPresenceName(draft.name),
    step: (draft.step as string) === "texts" ? "identity" : draft.step,
    features: draft.features.slice(0, FEATURES_MAX),
    options: Array.isArray(draft.options) ? draft.options : [],
    folders,
    pages: arrangePages(draft.pages.map(normalizePage), folders)
  };
};

export const updateDraft = (definition: CreatorDefinition, baseRevision: number, assets: CreatorAssets, now = Date.now()): CreatorDraft =>
  normalizeDraft({
    ...definition,
    id: creatorId(),
    createdAt: now,
    updatedAt: now,
    step: "review",
    assets,
    baseRevision
  });

export const findUpdateDraft = (drafts: CreatorDraft[], slug: string, revision: number): CreatorDraft | undefined =>
  drafts.find((draft) => draft.baseRevision === revision && draft.submission?.status !== "published" && presenceSlug(draft.name) === slug);

export const toIdentifier = (value: string): string => {
  const words = value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);

  if (words.length === 0) return "";

  const camel = words
    .map((word) => (word === word.toUpperCase() ? word.toLowerCase() : word))
    .map((word, index) => (index === 0 ? word[0].toLowerCase() : word[0].toUpperCase()) + word.slice(1))
    .join("");
  const safe = /^[a-z]/.test(camel) ? camel : `v${camel}`;
  return safe.slice(0, IDENTIFIER_MAX_LENGTH);
};

export const createVariable = (name: string, source: CreatorSource, sample?: string): CreatorVariable => ({
  id: creatorId(),
  name: toIdentifier(name),
  source,
  sample
});

export const presenceSlug = (name: string): string => name.trim().toLowerCase().replace(/\s+/g, "-");

// The presences repository sorts folders under `src/<A-Z>/`: the first letter must be a Latin one.
export const presenceFolder = (name: string): string => {
  const trimmed = name.trim();
  const letter = trimmed.normalize("NFD").charAt(0).toUpperCase();
  return `src/${letter}/${trimmed}`;
};

// Drops characters outside the Latin script (CJK, emoji, symbols) that the publishing pipeline cannot handle.
export const cleanPresenceName = (name: string): string => name.replace(/[^\p{Script=Latin}\p{N} .+!&'-]/gu, "");

export const isValidPresenceName = (name: string): boolean =>
  new RegExp(String.raw`^[\p{Script=Latin}\p{N}][\p{Script=Latin}\p{N} .+!&'-]{0,${PRESENCE_NAME_MAX_LENGTH - 1}}$`, "u").test(name.trim());

export const normalizeDomain = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/[/?#].*$/, "")
    .replace(/:\d+$/, "")
    .replace(/^www\./, "");

export const isValidDomain = (value: string): boolean => /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(value);

export const textIn = (text: LocalizedText, locale: LongLocale): string => text[locale]?.trim() ?? "";

export const pageKey = (page: CreatorPage, index: number): string => toIdentifier(page.name) || `page${index + 1}`;

export const touch = (draft: CreatorDraft, now = Date.now()): CreatorDraft => ({
  ...draft,
  updatedAt: now
});

const RESERVED_NAMES: ReadonlySet<string> = new Set(
  [
    "arguments await break case catch class const continue debugger default delete do else enum eval export extends false finally for function",
    "if implements import in instanceof interface let new null package private protected public return static super switch this throw true try",
    "typeof undefined var void while with yield",
    "baseStrings buttons createMediaTimestamps ctx currentPath data document isEnabled media numberOf pageStartedAt pageUrl pathname presence",
    "readAddressQuery readAddressSegment readImage readLink readMeta readTabTitle readText showButtons strings textOf timestamps window"
  ]
    .join(" ")
    .split(" ")
);

const GENERATED_NAME = /^(rule\d+Matches|buttonUrl\d+|textStep[A-Z][a-zA-Z]*)$/;

export const isReservedName = (name: string): boolean => RESERVED_NAMES.has(name) || GENERATED_NAME.test(name);

const freeName = (others: CreatorVariable[], base: string): string => {
  const taken = new Set(others.map((entry) => entry.name));
  let name = base;

  for (let index = 2; taken.has(name) || isReservedName(name); index++) name = `${base}${index}`;

  return name;
};

export const addVariable = (page: CreatorPage, variable: CreatorVariable): {
  page: CreatorPage;
  variable: CreatorVariable;
} => {
  const added = {
    ...variable,
    name: freeName(page.variables, variable.name || "value")
  };
  return {
    page: {
      ...page,
      variables: [...page.variables, added]
    },
    variable: added
  };
};

const replaceToken = <T>(value: T, from: string, to: string): T => JSON.parse(JSON.stringify(value).replaceAll(`{${from}}`, `{${to}}`));

export const renameVariable = (page: CreatorPage, id: string, next: string): CreatorPage => {
  const current = page.variables.find((entry) => entry.id === id);

  if (!current || !next || current.name === next) return page;

  const name = freeName(
    page.variables.filter((entry) => entry.id !== id),
    next
  );
  const rename = <T>(value: T): T => replaceToken(value, current.name, name);

  return {
    ...page,
    variables: page.variables.map((entry) => (entry.id === id ? { ...entry, name } : entry)),
    details: rename(page.details),
    state: rename(page.state),
    largeImage: rename(page.largeImage),
    smallImage: page.smallImage && rename(page.smallImage),
    buttons: rename(page.buttons),
    conditions: rename(page.conditions)
  };
};

export const unusedVariables = (page: CreatorPage): CreatorVariable[] => {
  const { variables, match: _match, name: _name, ...shown } = page;
  const body = JSON.stringify(shown);
  const used = new Set<string>();
  const keep = (variable: CreatorVariable | undefined): void => {
    if (!variable || used.has(variable.id)) return;

    used.add(variable.id);
    const { source } = variable;
    if (source.kind === "derived") keep(variables.find((entry) => entry.id === source.from));
  };

  for (const variable of variables) if (body.includes(`{${variable.name}}`) || body.includes(`"${variable.id}"`)) keep(variable);

  return variables.filter((variable) => !used.has(variable.id));
};

export const removeUnusedVariables = (pages: CreatorPage[]): CreatorPage[] =>
  pages.map((page) => {
    const unused = new Set(unusedVariables(page).map((variable) => variable.id));
    return unused.size === 0 ? page : { ...page, variables: page.variables.filter((variable) => !unused.has(variable.id)) };
  });

export const removeVariable = (page: CreatorPage, id: string): CreatorPage => ({
  ...page,
  variables: page.variables.filter((variable) => variable.id !== id),
  largeImage: page.largeImage.kind === "variable" && page.largeImage.variableId === id ? { kind: "logo" } : page.largeImage,
  smallImage: page.smallImage?.kind === "variable" && page.smallImage.variableId === id ? undefined : page.smallImage,
  buttons: page.buttons.map((button) => (button.link.kind === "variable" && button.link.variableId === id ? { ...button, link: { kind: "page" } } : button))
});