import { RiExternalLinkLine, RiFileCodeLine, RiGithubLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { openUrl } from "@/shared/browser-links";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";
import { Section } from "@/ui/section";
import { Group } from "@/ui/card";
import { Row } from "@/ui/row";

const leadingIcon = "flex size-8 items-center justify-center rounded-md bg-hover text-muted [&>svg]:size-4";

export const GeneratedFiles = ({ draft }: {
  draft: CreatorDraft;
}) => {
  const { t } = useI18n();
  const prUrl = draft.submission?.prUrl;

  return (
    <Section title={t("creator.review.developers")}>
      <Group>
        <Row
          leading={
            <span className={leadingIcon}>
              <RiFileCodeLine />
            </span>
          }
          title={t("creator.review.files")}
          description={t("creator.review.filesHint")}
          trailing={<RiExternalLinkLine className="size-4 text-muted" />}
          onClick={() => openUrl(chrome.runtime.getURL(`sidepanel/index.html?files=${encodeURIComponent(draft.id)}`))}
        />
        {prUrl && (
          <Row
            leading={
              <span className={leadingIcon}>
                <RiGithubLine />
              </span>
            }
            title={t("creator.submit.pullRequest")}
            trailing={<RiExternalLinkLine className="size-4 text-muted" />}
            onClick={() => openUrl(prUrl)}
          />
        )}
      </Group>
    </Section>
  );
};