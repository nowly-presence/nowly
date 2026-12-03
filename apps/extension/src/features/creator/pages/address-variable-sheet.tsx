import { useEffect, useState } from "react";
import { useI18n } from "@/hooks/i18n-provider";
import { sendMessage } from "@/lib/messages";
import { ADDRESS_QUERY_NAME_MAX, ADDRESS_SEGMENT_MAX, addressSourceValid, isAddressSource, readAddressPart, type AddressSource } from "@nowly/presence-creator/creator-address";
import { createVariable, toIdentifier } from "@nowly/presence-creator/creator-draft";
import type { CreatorVariable } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { Field } from "@/ui/field";
import { Input } from "@/ui/input";
import { Segmented } from "@/ui/segmented";
import { Sheet } from "@/ui/sheet";

type AddressKind = AddressSource["kind"];

const sourceOf = (kind: AddressKind, index: string, query: string): AddressSource =>
  kind === "addressSegment" ? { kind, index: Number(index) } : { kind, name: query.trim() };

export const AddressVariableSheet = ({ open, editing, onClose, onSave }: {
  open: boolean;
  editing: CreatorVariable | null;
  onClose: () => void;
  onSave: (variable: CreatorVariable) => void;
}) => {
  const { t } = useI18n();
  const [kind, setKind] = useState<AddressKind>("addressSegment");
  const [index, setIndex] = useState("2");
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [href, setHref] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    const source = editing && isAddressSource(editing.source) ? editing.source : null;
    setKind(source?.kind ?? "addressSegment");
    setIndex(source?.kind === "addressSegment" ? String(source.index) : "2");
    setQuery(source?.kind === "addressQuery" ? source.name : "");
    setName(editing?.name ?? "");
    setHref(null);
    void sendMessage("CREATOR_EXTRACT", {
      variables: []
    }).then((result) => setHref((result.ok ? result.extraction.url : result.url) ?? null));
  }, [open, editing]);

  const source = sourceOf(kind, index, query);
  const valid = addressSourceValid(source);
  const value = valid && href ? readAddressPart(href, source) : undefined;
  const identifier = editing ? editing.name : toIdentifier(name);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("creator.address.title")}
      description={t("creator.address.description")}
      closeLabel={t("action.close")}
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            {t("action.cancel")}
          </Button>
          <Button
            className="flex-1"
            disabled={!valid || !identifier}
            onClick={() => onSave(editing ? { ...editing, source, sample: value ?? editing.sample } : createVariable(identifier, source, value))}
          >
            {t("action.save")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <Segmented<AddressKind>
          label={t("creator.address.kind")}
          value={kind}
          onChange={setKind}
          options={[
            {
              value: "addressSegment",
              label: t("creator.address.segment")
            },
            {
              value: "addressQuery",
              label: t("creator.address.query")
            }
          ]}
        />
        {kind === "addressSegment" ? (
          <Field label={t("creator.address.index")} hint={t("creator.address.indexHint")}>
            <Input type="number" inputMode="numeric" min={1} max={ADDRESS_SEGMENT_MAX} value={index} onChange={(event) => setIndex(event.target.value)} />
          </Field>
        ) : (
          <Field label={t("creator.address.queryName")} hint={t("creator.address.queryHint")}>
            <Input autoFocus value={query} maxLength={ADDRESS_QUERY_NAME_MAX} onChange={(event) => setQuery(event.target.value)} spellCheck={false} />
          </Field>
        )}
        <div className="flex flex-col gap-1.5 rounded-md bg-hover p-3">
          <span className="text-label-sm text-muted">{t("creator.variables.found")}</span>
          <span className="text-body-sm break-words">{value ?? t("creator.variables.empty")}</span>
          {href && <span className="truncate font-mono text-label-sm text-muted">{href}</span>}
        </div>
        {!editing && (
          <Field
            label={t("creator.variables.name")}
            hint={
              identifier
                ? t("creator.variables.nameHint", { token: `{${identifier}}` })
                : t("creator.variables.nameEmpty")
            }
          >
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder={t("creator.variables.namePlaceholder")} />
          </Field>
        )}
      </div>
    </Sheet>
  );
};