import { useState } from "react";
import { RiArrowRightSLine, RiErrorWarningFill } from "@remixicon/react";
import { cn } from "@/ui/cn";
import { Sheet } from "@/ui/sheet";
import { useI18n, type MessageKey } from "@/hooks/i18n-provider";
import { FEATURE_MAX_LENGTH } from "@nowly/presence-creator/creator-draft";
import { DESCRIPTION_MAX_LENGTH, LONG_DESCRIPTION_MAX_LENGTH, type CreatorIssue, type CreatorIssueCode } from "@nowly/presence-creator/creator-validation";
import { longLocaleName } from "@/shared/locales";

const ISSUE_KEYS: Record<CreatorIssueCode, MessageKey> = {
  thumbnailMissing: "creator.issue.thumbnailMissing",
  thumbnailRights: "creator.issue.thumbnailRights",
  logoMissing: "creator.issue.logoMissing",
  iconMissing: "creator.issue.iconMissing",
  iconOpaque: "creator.issue.iconOpaque",
  nameMissing: "creator.issue.nameMissing",
  nameInvalid: "creator.issue.nameInvalid",
  nameTaken: "creator.issue.nameTaken",
  discordAppIdInvalid: "creator.issue.discordAppIdInvalid",
  domainMissing: "creator.issue.domainMissing",
  domainInvalid: "creator.issue.domainInvalid",
  colorInvalid: "creator.issue.colorInvalid",
  englishRequired: "creator.issue.englishRequired",
  descriptionMissing: "creator.issue.descriptionMissing",
  descriptionTooLong: "creator.issue.descriptionTooLong",
  longDescriptionTooLong: "creator.issue.longDescriptionTooLong",
  featuresMissing: "creator.issue.featuresMissing",
  featureTooLong: "creator.issue.featureTooLong",
  pagesMissing: "creator.issue.pagesMissing",
  pageDetailsMissing: "creator.issue.pageDetailsMissing",
  pageUnknownVariable: "creator.issue.pageUnknownVariable",
  pageVariableInvalid: "creator.issue.pageVariableInvalid",
  pageButtonLabelMissing: "creator.issue.pageButtonLabelMissing",
  pageButtonUrlInvalid: "creator.issue.pageButtonUrlInvalid",
  pageImageUrlInvalid: "creator.issue.pageImageUrlInvalid",
  pageCatchAllNotLast: "creator.issue.pageCatchAllNotLast",
  pageAddressInvalid: "creator.issue.pageAddressInvalid",
  pageConditionInvalid: "creator.issue.pageConditionInvalid",
  pageConditionTextMissing: "creator.issue.pageConditionTextMissing",
  optionInvalid: "creator.issue.optionInvalid",
  optionLabelMissing: "creator.issue.optionLabelMissing",
  optionChoiceLabelMissing: "creator.issue.optionChoiceLabelMissing"
};

const MAX_LENGTHS: Partial<Record<CreatorIssueCode, number>> = {
  descriptionTooLong: DESCRIPTION_MAX_LENGTH,
  longDescriptionTooLong: LONG_DESCRIPTION_MAX_LENGTH,
  featureTooLong: FEATURE_MAX_LENGTH
};

export const useIssueText = (showLanguage: boolean) => {
  const { t } = useI18n();
  return (issue: CreatorIssue): string => {
    const message = t(ISSUE_KEYS[issue.code], {
      page: issue.page || t("creator.untitled"),
      detail: issue.detail ?? "",
      max: MAX_LENGTHS[issue.code] ?? 0
    });
    return showLanguage && issue.locale
      ? t("creator.issue.withLanguage", {
          message,
          language: longLocaleName(issue.locale)
        })
      : message;
  };
};

type CreatorIssueListProps = {
  issues: CreatorIssue[];
  showLanguage: boolean;
  actionFor: (issue: CreatorIssue) => (() => void) | undefined;
};

const BAR_CLASS = "flex min-h-11 w-full items-center gap-2.5 rounded-md border border-danger/20 bg-danger/5 px-3 py-2 text-left text-label-md text-ink";

export const CreatorIssueList = ({ issues, showLanguage, actionFor }: CreatorIssueListProps) => {
  const { t } = useI18n();
  const text = useIssueText(showLanguage);
  const [open, setOpen] = useState(false);
  const [first] = issues;

  if (!first) return null;

  const single = issues.length === 1;
  const title = t("creator.review.toFix", { count: issues.length });
  const action = single ? actionFor(first) : () => setOpen(true);
  const content = (
    <>
      <RiErrorWarningFill className="size-[18px] shrink-0 text-danger" aria-hidden />
      <span className="min-w-0 flex-1 font-medium">{single ? text(first) : title}</span>
      {action && <RiArrowRightSLine className="size-5 shrink-0 text-muted" aria-hidden />}
    </>
  );

  return (
    <>
      {action ? (
        <button type="button" onClick={action} className={cn(BAR_CLASS, "cursor-pointer transition-colors hover:bg-danger/10")}>
          {content}
        </button>
      ) : (
        <div role="status" className={BAR_CLASS}>
          {content}
        </div>
      )}
      <Sheet open={open && !single} onClose={() => setOpen(false)} title={title} closeLabel={t("action.close")}>
        <ul className="divide-y divide-line overflow-hidden rounded-md border border-line bg-surface">
          {issues.map((issue, index) => {
            const select = actionFor(issue);
            return (
              <li key={`${issue.code}-${issue.page ?? ""}-${issue.locale ?? ""}-${issue.detail ?? ""}-${index}`}>
                <button
                  type="button"
                  disabled={!select}
                  onClick={() => {
                    setOpen(false);
                    select?.();
                  }}
                  className="flex min-h-12 w-full items-center gap-2.5 px-3 py-2.5 text-left text-label-md text-ink enabled:cursor-pointer enabled:hover:bg-hover"
                >
                  <RiErrorWarningFill className="size-4 shrink-0 text-danger" aria-hidden />
                  <span className="min-w-0 flex-1">{text(issue)}</span>
                  {select && <RiArrowRightSLine className="size-5 shrink-0 text-muted" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </>
  );
};