import { useI18n } from "@/hooks/i18n-provider";
import { isImageVariable } from "@nowly/presence-creator/creator-activity";
import type { CreatorImage, CreatorPage } from "@nowly/presence-creator/creator-types";
import { Frame } from "@/ui/frame";
import { Switch } from "@/ui/switch";
import { UrlSourceField, type UrlSource } from "@/features/creator/pages/url-source-field";

const toUrlSource = (image: CreatorImage): UrlSource => (image.kind === "logo" ? { kind: "default" } : image);

const toImage = (source: UrlSource): CreatorImage => (source.kind === "default" ? { kind: "logo" } : source);

export const PageImageFrame = ({ page, onChange }: {
  page: CreatorPage;
  onChange: (page: CreatorPage) => void;
}) => {
  const { t } = useI18n();
  const candidates = page.variables.filter((variable) => isImageVariable(variable, page));

  const small = page.smallImage;

  return (
    <Frame title={t("creator.page.image")} description={t("creator.page.imageHint")}>
      <UrlSourceField
        read="image"
        label={t("creator.page.image")}
        defaultLabel={t("creator.page.imageLogo")}
        value={toUrlSource(page.largeImage)}
        page={page}
        candidates={candidates}
        onChange={(next, source) =>
          onChange({
            ...next,
            largeImage: toImage(source)
          })
        }
      />
      <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
        <div className="flex flex-col">
          <span className="text-label-lg font-medium">{t("custom.field.smallImage")}</span>
          <span className="text-label-md text-muted">{t("custom.field.smallImageHint")}</span>
        </div>
        <Switch
          checked={Boolean(small)}
          label={t("custom.field.smallImage")}
          onChange={(enabled) =>
            onChange({
              ...page,
              smallImage: enabled ? { kind: "icon" } : undefined
            })
          }
        />
      </div>
      {small && (
        <UrlSourceField
          read="image"
          label={t("custom.field.smallImage")}
          defaultLabel={t("creator.conditions.smallIcon")}
          value={small.kind === "icon" ? { kind: "default" } : small}
          page={page}
          candidates={candidates}
          onChange={(next, source) =>
            onChange({
              ...next,
              smallImage: source.kind === "default" ? { kind: "icon" } : source
            })
          }
        />
      )}
    </Frame>
  );
};