import { useState } from "react";
import { RiCheckLine, RiEyeLine, RiEyeOffLine, RiFileCopyLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { highlightCode } from "@/lib/highlight";
import { aiSession, useAiSession } from "@/features/ai-builder/session";
import { Button } from "@/ui/button";
import { ButtonGroup } from "@/ui/button-group";
import { TOKEN_CLASSES } from "@/ui/code-block";
import { Frame } from "@/ui/frame";
import { AI_PROMPT } from "@/shared/builder/guide";

const COPIED_MS = 1600;

const useCopy = (value: string) => {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    void navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), COPIED_MS);
  };

  return { copied, copy };
};

const CopyIconButton = ({ value }: {
  value: string;
}) => {
  const { t } = useI18n();
  const { copied, copy } = useCopy(value);

  return (
    <Button size="icon-sm" variant="ghost" aria-label={t("ai.copy")} title={t("ai.copy")} onClick={copy}>
      {copied ? <RiCheckLine className="size-4" /> : <RiFileCopyLine className="size-4" />}
    </Button>
  );
};

const CopyConfigButton = ({ value, label = "ai.wait.copyConfig" }: {
  value: string;
  label?: "ai.wait.copyConfig" | "ai.wait.copyPrompt";
}) => {
  const { t } = useI18n();
  const { copied, copy } = useCopy(value);

  return (
    <Button size="sm" icon={copied ? <RiCheckLine className="size-4" /> : <RiFileCopyLine className="size-4" />} onClick={copy}>
      {t(label)}
    </Button>
  );
};

const ValueRow = ({ label, value, shown, onToggle }: {
  label: string;
  value: string;
  shown: string;
  onToggle?: () => void;
}) => {
  const { t } = useI18n();

  return (
    <div className="flex items-center gap-3 py-2 pr-2 pl-4">
      <span className="w-24 shrink-0 text-label-md text-muted">{label}</span>
      <code className="min-w-0 flex-1 truncate font-mono text-label-md text-ink">{shown}</code>
      <ButtonGroup label={label}>
        {onToggle && (
          <Button size="icon-sm" variant="ghost" aria-label={t("ai.wait.reveal")} title={t("ai.wait.reveal")} onClick={onToggle}>
            {shown === value ? <RiEyeOffLine className="size-4" /> : <RiEyeLine className="size-4" />}
          </Button>
        )}
        <CopyIconButton value={value} />
      </ButtonGroup>
    </div>
  );
};

export const DeveloperWaiting = () => {
  const { t } = useI18n();
  const { port, token, mode, url: cloud } = useAiSession();
  const [revealed, setRevealed] = useState(false);
  const url = mode === "cloud" ? cloud : `http://127.0.0.1:${port}/mcp`;
  const masked = `${token.slice(0, 4)}${"*".repeat(12)}`;
  const config = `{\n  "mcpServers": {\n    "nowly": {\n      "url": "${url}",\n      "headers": { "Authorization": "Bearer ${token}" }\n    }\n  }\n}`;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-5 py-16">
      <header className="flex flex-col gap-2 text-center">
        <h1 className="text-headline-md font-medium tracking-[-0.4px] text-ink">{t("ai.wait.title")}</h1>
        <p className="text-body-sm text-balance text-muted">{t(mode === "cloud" ? "ai.wait.cloudText" : "ai.wait.text")}</p>
      </header>

      <Frame title={t("ai.wait.connection")} padded={false}>
        <ValueRow label={t("ai.wait.url")} value={url} shown={url} />
        <ValueRow label={t("ai.wait.token")} value={token} shown={revealed ? token : masked} onToggle={() => setRevealed((current) => !current)} />
      </Frame>

      <Frame title={t("ai.wait.config")} description={t("ai.wait.configText")} action={<CopyConfigButton value={config} />} padded={false}>
        <pre className="scroll-thin overflow-auto p-4 font-mono text-label-sm leading-[1.7]">
          <code>
            {highlightCode(config, "json").map((token, index) => (
              <span key={index} className={TOKEN_CLASSES[token.kind]}>
                {token.text}
              </span>
            ))}
          </code>
        </pre>
      </Frame>

      <Frame
        title={t("ai.wait.prompt")}
        description={t("ai.wait.promptText")}
        action={<CopyConfigButton value={AI_PROMPT} label="ai.wait.copyPrompt" />}
        padded={false}
      >
        <pre className="scroll-thin max-h-48 overflow-auto p-4 font-mono text-label-sm leading-[1.7] whitespace-pre-wrap text-muted">{AI_PROMPT}</pre>
      </Frame>

      <div className="flex flex-col items-center gap-3">
        <p className="text-center text-label-md text-muted">{t(mode === "cloud" ? "ai.wait.cloudNote" : "ai.wait.note")}</p>
        {mode === "cloud" && (
          <Button size="sm" variant="ghost" onClick={aiSession.resetToken}>
            {t("ai.wait.resetToken")}
          </Button>
        )}
      </div>
    </div>
  );
};