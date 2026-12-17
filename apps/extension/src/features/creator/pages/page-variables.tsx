import { useState } from "react";
import { RiAddLine, RiCursorLine, RiDeleteBinLine, RiEditLine, RiEyeLine, RiInformationLine, RiMagicLine } from "@remixicon/react";
import { useI18n, type MessageKey } from "@/hooks/i18n-provider";
import { sendMessage } from "@/lib/messages";
import { readableName } from "@/lib/readable-name";
import { isAddressSource } from "@nowly/presence-creator/creator-address";
import { isDerived, resolveVariableValues } from "@nowly/presence-creator/creator-derived";
import { addVariable, createVariable, removeVariable, renameVariable } from "@nowly/presence-creator/creator-draft";
import type { CreatorPage, CreatorPick, CreatorSource, CreatorVariable } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { DotSeparator } from "@/ui/dot-separator";
import { ButtonGroup } from "@/ui/button-group";
import { Group } from "@/ui/card";

import { Frame } from "@/ui/frame";
import { Row } from "@/ui/row";
import { Sheet } from "@/ui/sheet";
import { useToast } from "@/ui/toast";
import { usePicker } from "@/features/creator/pages/use-picker";
import { AddressVariableSheet } from "@/features/creator/pages/address-variable-sheet";
import { VariableSheet } from "@/features/creator/pages/variable-sheet";
import { RenameVariableSheet } from "@/features/creator/pages/rename-variable-sheet";
import { TransformSheet, type TransformTarget } from "@/features/creator/pages/derive/transform-sheet";

type QuickSource = {
  key: MessageKey;
  hint: MessageKey;
  name: string;
  source: CreatorSource;
};

const QUICK_SOURCES: QuickSource[] = [
  {
    key: "creator.variables.playing",
    hint: "creator.variables.playingHint",
    name: "isPlaying",
    source: { kind: "playing" }
  },
  {
    key: "creator.variables.url",
    hint: "creator.variables.urlHint",
    name: "url",
    source: { kind: "url" }
  },
  {
    key: "creator.variables.tabTitle",
    hint: "creator.variables.tabTitleHint",
    name: "tabTitle",
    source: { kind: "tabTitle" }
  },
  {
    key: "creator.variables.ogTitle",
    hint: "creator.variables.ogTitleHint",
    name: "previewTitle",
    source: {
      kind: "meta",
      property: "og:title"
    }
  },
  {
    key: "creator.variables.ogDescription",
    hint: "creator.variables.ogDescriptionHint",
    name: "previewDescription",
    source: {
      kind: "meta",
      property: "og:description"
    }
  },
  {
    key: "creator.variables.ogImage",
    hint: "creator.variables.ogImageHint",
    name: "previewImage",
    source: {
      kind: "meta",
      property: "og:image"
    }
  }
];

export const useSourceLabel = () => {
  const { t } = useI18n();
  return (source: CreatorSource): string => {
    if (source.kind === "element") return source.selector;
    if (source.kind === "addressSegment") return t("creator.address.labelSegment", { index: String(source.index) });
    if (source.kind === "addressQuery") return t("creator.address.labelQuery", { name: source.name });

    const quick = QUICK_SOURCES.find(
      (entry) => entry.source.kind === source.kind && (source.kind !== "meta" || (entry.source.kind === "meta" && entry.source.property === source.property))
    );
    return quick ? t(quick.key) : source.kind;
  };
};

export const PageVariables = ({ page, onChange }: {
  page: CreatorPage;
  onChange: (page: CreatorPage) => void;
}) => {
  const { t } = useI18n();
  const sourceLabel = useSourceLabel();
  const { toast } = useToast();
  const [renaming, setRenaming] = useState<CreatorVariable | null>(null);
  const { picking, pick: startPick } = usePicker();
  const [pick, setPick] = useState<CreatorPick | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [transform, setTransform] = useState<TransformTarget | null>(null);
  const [addressSheet, setAddressSheet] = useState<{
    editing: CreatorVariable | null;
  } | null>(null);
  const samples = resolveVariableValues(page, (variable) => variable.sample);

  const add = (
    <Button
      size="sm"
      icon={<RiCursorLine className="size-3.5" />}
      loading={picking}
      onClick={() =>
        void startPick().then((picked) => {
          if (picked) setPick(picked);
        })
      }
    >
      <span className="@sm:hidden">{t("creator.variables.add")}</span>
      <span className="hidden @sm:inline">{t("creator.variables.addLong")}</span>
    </Button>
  );

  return (
    <Frame
      title={t("creator.variables.title")}
      description={t("creator.variables.hint")}
      padded={false}
      empty={page.variables.length === 0}
      action={add}
      footer={
        <>
          <span className="text-label-md text-muted">{t("creator.variables.notFound")}</span>
          <Button size="sm" variant="link" icon={<RiAddLine className="size-3.5" />} onClick={() => setQuickOpen(true)}>
            {t("creator.variables.more")}
          </Button>
        </>
      }
    >
      {page.variables.map((variable) => (
        <Row
          key={variable.id}
          title={<span title={variable.source.kind === "element" ? variable.source.selector : undefined}>{readableName(variable.name)}</span>}
          description={
            <span className="flex items-center gap-1.5">
              {variable.source.kind === "derived" ? (
                <>
                  <span className="shrink-0">
                    {t("creator.derive.from", {
                      name: readableName(page.variables.find((entry) => variable.source.kind === "derived" && entry.id === variable.source.from)?.name ?? "")
                    })}
                  </span>
                  {samples[variable.name] && <DotSeparator />}
                  <span className="truncate">{samples[variable.name]}</span>
                </>
              ) : (
                <span className="block truncate">
                  {variable.sample ? variable.sample : variable.source.kind === "element" ? t("creator.variables.noSample") : sourceLabel(variable.source)}
                </span>
              )}
            </span>
          }
          trailing={
            <ButtonGroup label={variable.name}>
              {isDerived(variable) && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("creator.derive.edit", { name: variable.name })}
                  onClick={() => {
                    const from = page.variables.find((entry) => entry.id === variable.source.from);
                    if (from) setTransform({
                      from,
                      editing: variable
                    });
                  }}
                >
                  <RiEditLine className="size-4" />
                </Button>
              )}
              {isAddressSource(variable.source) && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("creator.address.edit", { name: variable.name })}
                  onClick={() => setAddressSheet({ editing: variable })}
                >
                  <RiEditLine className="size-4" />
                </Button>
              )}
              {!isDerived(variable) && !isAddressSource(variable.source) && (
                <Button variant="ghost" size="icon-sm" aria-label={t("creator.derive.edit", { name: variable.name })} onClick={() => setRenaming(variable)}>
                  <RiEditLine className="size-4" />
                </Button>
              )}
              {variable.source.kind === "element" && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("creator.variables.highlight", { name: variable.name })}
                  onClick={() => void sendMessage("CREATOR_HIGHLIGHT", { selector: variable.source.kind === "element" ? variable.source.selector : "" })}
                >
                  <RiEyeLine className="size-4" />
                </Button>
              )}
              {!isDerived(variable) && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("creator.derive.action", { name: variable.name })}
                  title={t("creator.derive.action", { name: variable.name })}
                  onClick={() => setTransform({ from: variable })}
                >
                  <RiMagicLine className="size-4" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon-sm"
                className="hover:text-danger"
                aria-label={t("creator.variables.remove", { name: variable.name })}
                onClick={() => {
                  const used = page.variables.some((entry) => isDerived(entry) && entry.source.from === variable.id);
                  if (used) toast(t("creator.variables.removeLocked", { name: readableName(variable.name) }), "error");
                  else onChange(removeVariable(page, variable.id));
                }}
              >
                <RiDeleteBinLine className="size-4" />
              </Button>
            </ButtonGroup>
          }
        />
      ))}
      <TransformSheet page={page} target={transform} onClose={() => setTransform(null)} onChange={onChange} />
      <RenameVariableSheet
        variable={renaming}
        onClose={() => setRenaming(null)}
        onSave={(id, name, selector) => {
          onChange(
            renameVariable(
              {
                ...page,
                variables: page.variables.map((entry) =>
                  entry.id === id && selector && entry.source.kind === "element" ? { ...entry, source: { ...entry.source, selector } } : entry
                )
              },
              id,
              name
            )
          );
          setRenaming(null);
        }}
      />
      <VariableSheet
        pick={pick}
        onClose={() => setPick(null)}
        onConfirm={(variable) => {
          onChange(addVariable(page, variable).page);
          setPick(null);
        }}
      />
      <AddressVariableSheet
        open={addressSheet !== null}
        editing={addressSheet?.editing ?? null}
        onClose={() => setAddressSheet(null)}
        onSave={(variable) => {
          const editing = addressSheet?.editing;
          onChange(
            editing
              ? renameVariable(
                  {
                    ...page,
                    variables: page.variables.map((entry) => (entry.id === variable.id ? { ...variable, name: editing.name } : entry))
                  },
                  variable.id,
                  variable.name
                )
              : addVariable(page, variable).page
          );
          setAddressSheet(null);
        }}
      />
      <Sheet
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        title={t("creator.variables.moreTitle")}
        description={t("creator.variables.moreDescription")}
        closeLabel={t("action.close")}
      >
        <div className="flex flex-col gap-3">
          <Group>
            <Row
              title={t("creator.variables.address")}
              description={t("creator.variables.addressHint")}
              align="start"
              trailing={<RiAddLine className="size-4 text-primary" aria-hidden />}
              onClick={() => {
                setQuickOpen(false);
                setAddressSheet({ editing: null });
              }}
            />
            {QUICK_SOURCES.map((entry) => (
              <Row
                key={entry.key}
                title={t(entry.key)}
                description={t(entry.hint)}
                align="start"
                trailing={<RiAddLine className="size-4 text-primary" aria-hidden />}
                onClick={() => {
                  onChange(addVariable(page, createVariable(entry.name, entry.source)).page);
                  setQuickOpen(false);
                }}
              />
            ))}
          </Group>
          <p className="flex items-start gap-1.5 text-label-md text-muted">
            <RiInformationLine className="mt-0.5 size-4 shrink-0" />
            {t("creator.variables.moreNote")}
          </p>
        </div>
      </Sheet>
    </Frame>
  );
};