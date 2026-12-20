import { useRef, useState, type DragEvent } from "react";
import { RiCheckLine, RiCloseLine, RiErrorWarningLine, RiImageAddLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Frame } from "@/ui/frame";
import { ACCEPTED_IMAGE_TYPES, ASSET_SPECS, isCreatorImageError, processAsset, type CreatorAssetKind, type ProcessedAsset } from "@/features/creator/creator-image";

type CreatorImageFieldProps = {
  kind: CreatorAssetKind;
  title: string;
  requirement: string;
  value?: string;
  background?: string;
  warning?: string;
  onChange: (asset: ProcessedAsset | null) => void;
};

const CHECKERBOARD = "repeating-conic-gradient(var(--color-hover) 0% 25%, var(--color-surface) 0% 50%) 50% / 16px 16px";

export const CreatorImageField = ({ kind, title, requirement, value, background, warning, onChange }: CreatorImageFieldProps) => {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [upscaled, setUpscaled] = useState(false);
  const [dragging, setDragging] = useState(false);
  const spec = ASSET_SPECS[kind];
  const square = kind !== "thumbnail";

  const handle = async (file: File | undefined) => {
    if (!file) return;

    setBusy(true);
    setError(null);

    try {
      const asset = await processAsset(file, kind);
      setUpscaled(asset.upscaled);
      onChange(asset);
    } catch (caught) {
      setError(
        isCreatorImageError(caught, "TOO_LARGE")
          ? t("creator.visuals.tooLarge")
          : t("creator.visuals.unreadable")
      );
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    void handle(event.dataTransfer.files[0]);
  };

  const pick = () => inputRef.current?.click();
  const messages = [error, value && upscaled ? t("creator.visuals.upscaled") : null, value ? warning : null].filter(Boolean).map((message) => (
    <span key={message} className="flex items-start gap-1.5 text-label-md text-danger">
      <RiErrorWarningLine className="mt-0.5 size-4 shrink-0" />
      {message}
    </span>
  ));

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <Frame
        title={title}
        badge={
          <span
            className={cn(
              "flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-label-sm tabular-nums",
              value && !error ? "bg-success-soft text-success" : "bg-surface text-muted"
            )}
            title={
              value
                ? t("creator.visuals.resized", {
                    width: spec.width,
                    height: spec.height
                  })
                : undefined
            }
          >
            {value && !error && <RiCheckLine className="size-3.5" aria-hidden />}
            {spec.width} × {spec.height}
          </span>
        }
        footer={messages.length > 0 ? <div className="flex flex-col gap-1">{messages}</div> : undefined}
        className={dragging ? "border-primary" : undefined}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label={t(value ? "creator.visuals.replaceNamed" : "creator.visuals.chooseNamed", { name: title })}
            onClick={pick}
            className={cn(
              "flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-hover text-muted transition-colors hover:border-line-strong",
              square ? "size-14" : "h-14 w-24"
            )}
            style={{ background: value && kind === "icon" ? (background ?? CHECKERBOARD) : undefined }}
          >
            {value ? (
              <img src={value} alt="" className={cn("size-full", kind === "icon" ? "object-contain p-2" : "object-cover")} />
            ) : (
              <RiImageAddLine className="size-5" />
            )}
          </button>
          <span className="min-w-0 flex-1 text-label-md text-muted">{busy ? t("creator.visuals.processing") : requirement}</span>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button variant="secondary" size="sm" loading={busy} onClick={pick}>
              {value ? t("creator.visuals.replace") : t("creator.visuals.choose")}
            </Button>
            {value && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("creator.visuals.removeNamed", { name: title })}
                title={t("creator.visuals.remove")}
                onClick={() => onChange(null)}
              >
                <RiCloseLine className="size-4" />
              </Button>
            )}
          </div>
        </div>
      </Frame>
      <input ref={inputRef} type="file" accept={ACCEPTED_IMAGE_TYPES} className="hidden" onChange={(event) => void handle(event.target.files?.[0])} />
    </div>
  );
};