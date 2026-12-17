import { RiDiscordFill, RiLightbulbLine, RiNewspaperLine, RiQuestionAnswerLine } from "@remixicon/react";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useFeatureReveals } from "@/hooks/feature-reveal-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { openUrl } from "@/shared/browser-links";
import { DISCORD_INVITE_URL } from "@/shared/constants";
import { Button } from "@/ui/button";
import { Group } from "@/ui/card";
import { IconTile } from "@/ui/icon-tile";
import { Row } from "@/ui/row";
import { Sheet } from "@/ui/sheet";
import { useDiscordPrompt } from "@/features/discord-prompt/use-discord-prompt";

const ICON_CLASS = "size-[18px] text-muted";

export const DiscordPrompt = () => {
  const { state } = useExtensionState();
  const { t } = useI18n();
  const { stack } = useNav();
  const { activeId } = useFeatureReveals();
  const eligible = state.ready && Object.keys(state.presences).length > 0 && stack.length === 0 && activeId === null;
  const { open, dismiss } = useDiscordPrompt(eligible, state.onboarding.nativeProfile?.id ?? null);

  const join = () => {
    openUrl(DISCORD_INVITE_URL);
    dismiss();
  };

  return (
    <Sheet
      open={open}
      onClose={dismiss}
      title={t("discord.title")}
      description={t("discord.description")}
      closeLabel={t("action.close")}
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={dismiss}>
            {t("discord.dismiss")}
          </Button>
          <Button className="flex-1" icon={<RiDiscordFill />} onClick={join}>
            {t("discord.join")}
          </Button>
        </>
      }
    >
      <Group>
        <Row leading={<IconTile icon={<RiNewspaperLine className={ICON_CLASS} />} />} title={t("discord.perkNews")} />
        <Row leading={<IconTile icon={<RiQuestionAnswerLine className={ICON_CLASS} />} />} title={t("discord.perkHelp")} />
        <Row leading={<IconTile icon={<RiLightbulbLine className={ICON_CLASS} />} />} title={t("discord.perkIdeas")} />
      </Group>
    </Sheet>
  );
};