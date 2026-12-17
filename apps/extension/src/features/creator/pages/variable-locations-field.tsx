import { RiAddLine, RiDeleteBinLine, RiEyeLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { sendMessage } from "@/lib/messages";
import { SELECTOR_MAX_LENGTH } from "@nowly/presence-creator/creator-schema";
import { Button } from "@/ui/button";
import { Field } from "@/ui/field";
import { useToast } from "@/ui/toast";
import { usePicker } from "@/features/creator/pages/use-picker";

const LOCATION_SEPARATOR = ", ";

export const VariableLocationsField = ({ selector, onChange }: {
  selector: string;
  onChange: (selector: string) => void;
}) => {
  const { t } = useI18n();
  const { toast } = useToast();
  const { picking, pick } = usePicker();
  const locations = selector.split(LOCATION_SEPARATOR);

  const add = () =>
    void pick().then((picked) => {
      if (!picked || locations.includes(picked.selector)) return;

      const next = [...locations, picked.selector].join(LOCATION_SEPARATOR);
      if (next.length > SELECTOR_MAX_LENGTH) toast(t("creator.variables.locationsFull"), "error");
      else onChange(next);
    });

  return (
    <Field label={t("creator.variables.locations")} hint={t("creator.variables.locationsHint")}>
      <div className="flex flex-col gap-2">
        {locations.map((location) => (
          <div key={location} className="flex items-center gap-1 rounded-md bg-hover py-1 pr-1 pl-3">
            <code className="min-w-0 flex-1 truncate text-label-sm text-muted" title={location}>
              {location}
            </code>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("creator.variables.highlight", { name: location })}
              onClick={() => void sendMessage("CREATOR_HIGHLIGHT", { selector: location })}
            >
              <RiEyeLine className="size-4" />
            </Button>
            {locations.length > 1 && (
              <Button
                variant="ghost"
                size="icon-sm"
                className="hover:text-danger"
                aria-label={t("creator.variables.remove", { name: location })}
                onClick={() => onChange(locations.filter((entry) => entry !== location).join(LOCATION_SEPARATOR))}
              >
                <RiDeleteBinLine className="size-4" />
              </Button>
            )}
          </div>
        ))}
        <Button variant="secondary" size="sm" className="self-start" loading={picking} icon={<RiAddLine className="size-3.5" />} onClick={add}>
          {t("creator.variables.addLocation")}
        </Button>
      </div>
    </Field>
  );
};