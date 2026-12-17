import { useEffect, useMemo, useState } from "react";
import { RiDownloadLine, RiFileCodeLine, RiFolder3Line } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { useResolvedTheme } from "@/hooks/use-theme";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { codeLanguageOf, highlightCode } from "@/lib/highlight";
import { CREATOR_DRAFTS_KEY, loadDrafts } from "@/shared/creator/creator-storage";
import { buildCreatorZip } from "@/shared/creator/creator-zip";
import { presenceFolder, presenceSlug } from "@nowly/presence-creator/creator-draft";
import { buildTextFiles } from "@nowly/presence-creator/creator-export";
import { validateDraft } from "@nowly/presence-creator/creator-validation";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { TOKEN_CLASSES } from "@/ui/code-block";
import { cn } from "@/ui/cn";

const downloadZip = (draft: CreatorDraft) => {
  const bytes = buildCreatorZip(draft);
  const url = URL.createObjectURL(new Blob([bytes.slice().buffer], { type: "application/zip" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${presenceSlug(draft.name) || "presence"}.zip`;
  link.click();
  URL.revokeObjectURL(url);
};

const useStoredDraft = (id: string) => {
  const [draft, setDraft] = useState<CreatorDraft>();

  useEffect(() => {
    const load = () => void loadDrafts().then((drafts) => setDraft(drafts[id]));
    load();
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local" && CREATOR_DRAFTS_KEY in changes) load();
    };
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, [id]);

  return draft;
};

export const FilesPage = ({ id }: {
  id: string;
}) => {
  const { t } = useI18n();
  useResolvedTheme(useExtensionState().state.settings.appearance);
  const draft = useStoredDraft(id);
  const files = useMemo(() => (draft ? buildTextFiles(draft) : []), [draft]);
  const [selected, setSelected] = useState<string>();

  if (!draft) return null;

  const root = `${presenceFolder(draft.name)}/`;
  const file = files.find((entry) => entry.path === selected) ?? files[0];
  const entries = files.map((entry) => {
    const parts = entry.path.replace(root, "").split("/");
    return {
      path: entry.path,
      name: parts[parts.length - 1],
      dir: parts.slice(0, -1).join("/")
    };
  });

  return (
    <div className="flex h-dvh flex-col bg-canvas text-ink">
      <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-2">
        <span className="min-w-0 flex-1 truncate text-label-lg font-medium">{draft.name}</span>
        <Button
          variant="secondary"
          size="sm"
          icon={<RiDownloadLine className="size-4" />}
          disabled={validateDraft(draft).length > 0}
          onClick={() => downloadZip(draft)}
        >
          {t("creator.review.export")}
        </Button>
      </header>
      <div className="flex min-h-0 flex-1">
        <nav aria-label={t("creator.review.files")} className="scroll-thin w-60 shrink-0 overflow-y-auto border-r border-line bg-surface p-2">
          {entries.map((entry, index) => (
            <div key={entry.path}>
              {entry.dir && entry.dir !== entries[index - 1]?.dir && (
                <div className="flex items-center gap-2 px-2 py-1.5 font-mono text-label-sm text-muted">
                  <RiFolder3Line className="size-4 shrink-0" />
                  <span className="truncate">{entry.dir}</span>
                </div>
              )}
              <button
                type="button"
                aria-current={entry.path === file?.path}
                onClick={() => setSelected(entry.path)}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-2 rounded-md py-1.5 pr-2 text-left font-mono text-label-sm transition-colors duration-150",
                  entry.dir ? "pl-7" : "pl-2",
                  entry.path === file?.path ? "bg-press text-ink" : "text-muted hover:bg-hover"
                )}
              >
                <RiFileCodeLine className="size-4 shrink-0" />
                <span className="truncate">{entry.name}</span>
              </button>
            </div>
          ))}
        </nav>
        <main className="flex min-w-0 flex-1 flex-col bg-surface">
          {file && (
            <>
              <div className="flex border-b border-line bg-canvas">
                <span className="flex items-center gap-2 border-r border-t-2 border-r-line border-t-primary bg-surface px-4 py-1.5 font-mono text-label-sm">
                  <RiFileCodeLine className="size-4 text-muted" />
                  {file.path.replace(root, "")}
                </span>
              </div>
              <div className="scroll-thin flex min-h-0 flex-1 items-start overflow-auto font-mono text-label-sm leading-[1.7]">
                <pre aria-hidden className="sticky left-0 min-w-12 select-none bg-surface py-2 pl-3 pr-4 text-right text-muted/60">
                  {file.content
                    .split("\n")
                    .map((_, index) => index + 1)
                    .join("\n")}
                </pre>
                <pre className="py-2 pr-6">
                  <code>
                    {highlightCode(file.content, codeLanguageOf(file.path)).map((token, index) => (
                      <span key={index} className={TOKEN_CLASSES[token.kind]}>
                        {token.text}
                      </span>
                    ))}
                  </code>
                </pre>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};