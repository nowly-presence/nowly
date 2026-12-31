"use client";

import { PresenceAssetRequestError, updatePresenceAsset, type PresenceAssetKind, type PresenceEntry } from "@/features/staff/api";
import { presenceIconUrl, presenceLogoUrl, presenceThumbnailUrl } from "@/lib/api-base";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Spinner } from "@nowly/ui";
import { buttonVariants } from "@nowly/ui/button-variants";
import { cn } from "@nowly/ui/utils";
import { useTranslations } from "next-intl";
import { useState, type ChangeEvent } from "react";

const MAX_BYTES = 4 * 1024 * 1024;

const SPECS: Record<
  PresenceAssetKind,
  {
    label: "banner" | "logo" | "icon";
    accept: string;
    format: "jpeg" | "png";
    width: number;
    height: number;
    previewClass: string;
  }
> = {
  thumbnail: {
    label: "banner",
    accept: "image/jpeg",
    format: "jpeg",
    width: 1920,
    height: 1080,
    previewClass: "aspect-video w-full max-w-md"
  },
  logo: {
    label: "logo",
    accept: "image/png",
    format: "png",
    width: 300,
    height: 300,
    previewClass: "size-28"
  },
  icon: {
    label: "icon",
    accept: "image/png",
    format: "png",
    width: 128,
    height: 128,
    previewClass: "size-20"
  }
};

const KINDS: readonly PresenceAssetKind[] = ["thumbnail", "logo", "icon"];

const readFile = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => (typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("READ_FAILED")));
    reader.onerror = () => reject(reader.error ?? new Error("READ_FAILED"));
    reader.readAsDataURL(file);
  });

const imageSize = (
  dataUrl: string
): Promise<{
  width: number;
  height: number;
} | null> =>
  new Promise((resolve) => {
    const image = new Image();
    image.onload = () =>
      resolve({
        width: image.naturalWidth,
        height: image.naturalHeight
      });
    image.onerror = () => resolve(null);
    image.src = dataUrl;
  });

export const PresenceAssetsDialog = ({ entry, revision, onClose, onUpdated }: {
  entry: PresenceEntry;
  revision: number;
  onClose: () => void;
  onUpdated: () => void;
}) => {
  const t = useTranslations("staff");
  const [pending, setPending] = useState<Partial<Record<PresenceAssetKind, string>>>({});
  const [busy, setBusy] = useState<PresenceAssetKind | null>(null);
  const [error, setError] = useState<{
    kind: PresenceAssetKind;
    key: string;
  } | null>(null);
  const [published, setPublished] = useState<PresenceAssetKind | null>(null);
  const suffix = revision ? `?v=${revision}` : "";
  const current: Record<PresenceAssetKind, string> = {
    thumbnail: `${presenceThumbnailUrl(entry.slug)}${suffix}`,
    logo: `${presenceLogoUrl(entry.slug)}${suffix}`,
    icon: `${presenceIconUrl(entry.slug)}${suffix}`
  };

  const pick = async (kind: PresenceAssetKind, event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";

    if (!file) return;

    setPublished(null);
    setError(null);

    if (file.size > MAX_BYTES) {
      setError({
        kind,
        key: "presences-assets-error-size"
      });
      return;
    }

    try {
      const dataUrl = await readFile(file);

      const spec = SPECS[kind];
      const type = spec.format === "jpeg" ? "image/jpeg" : "image/png";

      if (!dataUrl.startsWith(`data:${type};base64,`)) {
        setError({
          kind,
          key: "presences-assets-error-format"
        });
        return;
      }

      const size = await imageSize(dataUrl);

      if (!size || size.width !== spec.width || size.height !== spec.height) {
        setError({
          kind,
          key: size ? "presences-assets-error-dimensions" : "presences-assets-error-format"
        });
        return;
      }

      setPending((value) => ({
        ...value,
        [kind]: dataUrl
      }));
    } catch {
      setError({
        kind,
        key: "presences-assets-error-format"
      });
    }
  };

  const publish = (kind: PresenceAssetKind): void => {
    const image = pending[kind];

    if (!image) return;

    setBusy(kind);
    setError(null);
    setPublished(null);
    updatePresenceAsset(entry.slug, kind, image)
      .then(() => {
        setPending((value) => {
          const next = { ...value };
          delete next[kind];
          return next;
        });
        setPublished(kind);
        onUpdated();
      })
      .catch((caught: unknown) => {
        const reason = caught instanceof PresenceAssetRequestError ? caught.reason : null;
        setError({
          kind,
          key: reason ? `presences-assets-error-${reason}` : "presences-assets-error"
        });
      })
      .finally(() => setBusy(null));
  };

  return (
    <Dialog open onOpenChange={(open) => (!open && !busy ? onClose() : undefined)}>
      <DialogContent className="max-h-[90vh] gap-4 overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("presences-assets-title", { name: entry.name })}</DialogTitle>
          <DialogDescription>{t("presences-assets-description")}</DialogDescription>
        </DialogHeader>
        <div className="flex min-w-0 flex-col gap-3">
          {KINDS.map((kind) => {
            const spec = SPECS[kind];
            const preview = pending[kind] ?? current[kind];

            return (
              <div key={kind} className="flex min-w-0 flex-col gap-3 rounded-[12px] border border-foreground/10 p-3">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="text-sm font-medium text-foreground">{t(`presences-assets-${spec.label}`)}</p>
                  <p className="text-xs text-muted-foreground">{t(`presences-assets-spec-${spec.label}`)}</p>
                </div>
                <img src={preview} alt="" className={cn(spec.previewClass, "shrink-0 rounded-[10px] bg-foreground/6 object-cover ring-1 ring-foreground/10")} />
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    className={cn(
                      buttonVariants({
                        variant: "outline",
                        size: "sm"
                      }),
                      busy ? "pointer-events-none opacity-50" : "cursor-pointer"
                    )}
                  >
                    {t("presences-assets-choose")}
                    <input type="file" accept={spec.accept} className="sr-only" disabled={busy !== null} onChange={(event) => void pick(kind, event)} />
                  </label>
                  {pending[kind] ? (
                    <>
                      <Button size="sm" disabled={busy !== null} onClick={() => publish(kind)}>
                        {busy === kind ? <Spinner data-icon="inline-start" /> : null}
                        {t("presences-assets-publish")}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busy !== null}
                        onClick={() => {
                          setPending((value) => {
                            const next = { ...value };
                            delete next[kind];
                            return next;
                          });
                          setError(null);
                        }}
                      >
                        {t("peek-cancel")}
                      </Button>
                    </>
                  ) : null}
                </div>
                {error?.kind === kind ? <p className="break-words text-sm text-destructive">{t(error.key)}</p> : null}
                {published === kind && !pending[kind] && error?.kind !== kind ? (
                  <p className="text-sm text-muted-foreground">{t("presences-assets-published")}</p>
                ) : null}
              </div>
            );
          })}
        </div>
        <DialogFooter>
          <Button variant="ghost" disabled={busy !== null} onClick={onClose}>
            {t("presences-assets-close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};