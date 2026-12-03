import { useEffect, useMemo, useState } from "react";
import { RiCheckLine, RiCloseLine, RiMapPinLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { sendMessage } from "@/lib/messages";
import { isSiteTab, readPageAddress } from "@/lib/page-address";
import { buildPathRegex, defaultPartRules, parsePathRegex, PATH_PART_RULES, pathParts, regexMatchesPath, type PathPartRule } from "@nowly/presence-creator/creator-path-builder";
import { Button } from "@/ui/button";
import { Group } from "@/ui/card";
import { Field } from "@/ui/field";
import { Input } from "@/ui/input";
import { Select } from "@/ui/select";
import { Sheet } from "@/ui/sheet";
import { SwitchRow } from "@/ui/row";

export const PathRegexBuilder = ({ open, domain, current, onUse, onClose }: {
  open: boolean;
  domain: string;
  current: string;
  onUse: (source: string) => void;
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const [sample, setSample] = useState("");
  const [rules, setRules] = useState<PathPartRule[]>([]);
  const [nothingAfter, setNothingAfter] = useState(true);
  const [failed, setFailed] = useState(false);
  const path = readPageAddress(sample, domain).path;
  const parts = useMemo(() => pathParts(path), [path]);
  const source = buildPathRegex(parts, rules, nothingAfter);
  const matches = regexMatchesPath(source, path || "/");

  const changeSample = (value: string) => {
    const next = pathParts(readPageAddress(value, domain).path);
    setSample(value);
    setRules(defaultPartRules(next));
  };

  const useCurrentPage = async () => {
    const result = await sendMessage("CREATOR_EXTRACT", {
      variables: []
    });

    const url = result.ok ? result.extraction.url : result.url;

    if (!url || !URL.canParse(url) || !isSiteTab(url, domain)) {
      setFailed(true);
      return;
    }

    setFailed(false);
    changeSample(new URL(url).pathname);
  };

  useEffect(() => {
    if (!open) return;

    const saved = parsePathRegex(current.trim());

    if (!saved) {
      void useCurrentPage();
      return;
    }

    setFailed(false);
    setSample(`/${saved.parts.join("/")}`);
    setRules(saved.rules);
    setNothingAfter(saved.nothingAfter);
  }, [open]);

  const ruleOptions = (part: string) =>
    PATH_PART_RULES.map((rule) => ({
      value: rule,
      label: rule === "exact" ? t("creator.regex.exact", { part }) : t(`creator.regex.${rule}`)
    }));

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("creator.regex.title")}
      description={t("creator.regex.description")}
      closeLabel={t("action.close")}
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            {t("action.cancel")}
          </Button>
          <Button
            className="flex-1"
            disabled={!sample.trim()}
            onClick={() => {
              onUse(source);
              onClose();
            }}
          >
            {t("creator.regex.use")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field
          label={t("creator.regex.sample")}
          hint={failed ? t("creator.page.useCurrentUnreachable", { domain }) : t("creator.regex.sampleHint")}
          invalid={failed}
        >
          <Input value={sample} onChange={(event) => changeSample(event.target.value)} placeholder="/movie/42" spellCheck={false} />
        </Field>
        <Button variant="link" className="self-start" icon={<RiMapPinLine className="size-3.5" />} onClick={() => void useCurrentPage()}>
          {t("creator.page.useCurrent")}
        </Button>

        {parts.map((part, index) => (
          <Field
            key={`${index}:${part}`}
            label={t("creator.regex.part", {
              index: index + 1,
              part
            })}
          >
            <Select
              aria-label={t("creator.regex.part", {
                index: index + 1,
                part
              })}
              value={rules[index] ?? "exact"}
              options={ruleOptions(part)}
              onChange={(value) =>
                setRules((current) =>
                  parts.map((_, position) =>
                    position === index ? (PATH_PART_RULES.find((rule) => rule === value) ?? "exact") : (current[position] ?? "exact")
                  )
                )
              }
            />
          </Field>
        ))}

        <Group>
          <SwitchRow
            title={t("creator.regex.end")}
            description={t("creator.regex.endHint")}
            checked={nothingAfter}
            label={t("creator.regex.end")}
            onChange={setNothingAfter}
          />
        </Group>

        <Field label={t("creator.regex.result")}>
          <code className="block rounded-md border border-line bg-canvas px-3 py-2 text-label-md break-all">{source}</code>
        </Field>
        {sample.trim() !== "" && (
          <span role="status" className={`flex items-center gap-1.5 text-label-md ${matches ? "text-success" : "text-danger"}`}>
            {matches ? <RiCheckLine className="size-4" /> : <RiCloseLine className="size-4" />}
            {matches ? t("creator.regex.matches") : t("creator.regex.noMatch")}
          </span>
        )}
      </div>
    </Sheet>
  );
};