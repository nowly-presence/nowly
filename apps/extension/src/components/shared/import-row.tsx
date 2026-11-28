import { RiUpload2Line } from "@remixicon/react";
import { Group } from "@/ui/card";
import { IconTile } from "@/ui/icon-tile";
import { Row } from "@/ui/row";

export const ImportRow = ({ title, description, onClick }: { title: string; description: string; onClick: () => void }) => (
  <Group>
    <Row leading={<IconTile icon={<RiUpload2Line className="size-[18px] text-muted" />} />} title={title} description={description} onClick={onClick} />
  </Group>
);