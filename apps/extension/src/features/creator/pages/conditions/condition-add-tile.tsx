import type { ReactNode } from "react";
import { RiAddLine } from "@remixicon/react";
import { Group } from "@/ui/card";
import { IconTile } from "@/ui/icon-tile";
import { Row } from "@/ui/row";

export const ConditionAddTile = ({ icon, label, hint, disabled, bare = false, onClick }: {
  icon: ReactNode;
  label: string;
  hint: string;
  disabled: boolean;
  bare?: boolean;
  onClick: () => void;
}) => {
  const row = (
    <Row
      className={disabled ? "opacity-50" : undefined}
      leading={<IconTile icon={icon} />}
      title={label}
      description={hint}
      trailing={disabled ? undefined : <RiAddLine className="size-4 text-primary" aria-hidden />}
      onClick={disabled ? undefined : onClick}
    />
  );

  return bare ? row : <Group>{row}</Group>;
};