import { RiCheckLine, RiFolderLine, RiFolderOpenLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import type { CreatorFolder, CreatorPage } from "@nowly/presence-creator/creator-types";
import { Group } from "@/ui/card";
import { Row } from "@/ui/row";
import { Sheet } from "@/ui/sheet";

export const MoveToFolderSheet = ({ page, folders, onMove, onClose }: {
  page: CreatorPage | null;
  folders: CreatorFolder[];
  onMove: (folderId: string | undefined) => void;
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const choose = (folderId: string | undefined) => {
    onMove(folderId);
    onClose();
  };
  const mark = (selected: boolean) => (selected ? <RiCheckLine className="size-4 text-primary" /> : undefined);

  return (
    <Sheet open={page !== null} onClose={onClose} title={t("creator.folders.moveTitle")} description={page?.name} closeLabel={t("action.close")}>
      <Group>
        <Row
          leading={<RiFolderOpenLine className="size-[18px] text-muted" />}
          title={t("creator.folders.none")}
          trailing={mark(!page?.folderId)}
          onClick={() => choose(undefined)}
        />
        {folders.map((folder) => (
          <Row
            key={folder.id}
            leading={<RiFolderLine className="size-[18px] text-muted" />}
            title={folder.name}
            trailing={mark(page?.folderId === folder.id)}
            onClick={() => choose(folder.id)}
          />
        ))}
      </Group>
    </Sheet>
  );
};