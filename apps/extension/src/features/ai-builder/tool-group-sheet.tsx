import { useState } from "react";
import { RiArrowLeftLine, RiCheckLine, RiFileCopyLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { highlightCode } from "@/lib/highlight";
import { AI_TOOLS, toolExample, type AiTool, type AiToolGroup } from "@/features/ai-builder/tools";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { CodeBlock } from "@/ui/code-block";
import { Row } from "@/ui/row";
import { Sheet } from "@/ui/sheet";

const COPIED_MS = 1600;

export const ToolGroupSheet = ({ group, onClose }: {
  group: AiToolGroup;
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const [tool, setTool] = useState<AiTool | null>(null);
  const [copied, setCopied] = useState(false);

  const copy = () => {
    if (!tool) return;

    void navigator.clipboard.writeText(toolExample(tool));
    setCopied(true);
    setTimeout(() => setCopied(false), COPIED_MS);
  };

  return (
    <Sheet
      open
      onClose={onClose}
      closeLabel={t("action.close")}
      title={tool ? tool.name : t(`ai.group.${group}`)}
      description={tool?.description}
      footer={
        tool && (
          <>
            <Button variant="secondary" icon={<RiArrowLeftLine className="size-4" />} onClick={() => setTool(null)}>
              {t("action.back")}
            </Button>
            <Button className="flex-1" icon={copied ? <RiCheckLine className="size-4" /> : <RiFileCopyLine className="size-4" />} onClick={copy}>
              {copied ? t("ai.sheet.copied") : t("ai.sheet.copy")}
            </Button>
          </>
        )
      }
    >
      {tool ? (
        <div className="flex flex-col gap-3">
          <Badge tone="outline" className="self-start">
            {t(`ai.scope.${tool.scope}.title`)}
          </Badge>
          <CodeBlock tokens={highlightCode(toolExample(tool), "json")} />
        </div>
      ) : (
        <div className="-mx-4 -mb-4 divide-y divide-line border-t border-line">
          {AI_TOOLS.filter((entry) => entry.group === group).map((entry) => (
            <Row
              key={entry.name}
              title={<span className="font-mono">{entry.name}</span>}
              description={entry.description}
              chevron
              onClick={() => setTool(entry)}
            />
          ))}
        </div>
      )}
    </Sheet>
  );
};