"use client";

import { REPORT_CHOICES_MAX, REPORT_CHOICES_MIN, REPORT_MESSAGE_MAX_LENGTH } from "@/features/staff/reports/api";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Spinner, Textarea } from "@nowly/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";

const parseChoices = (value: string): string[] =>
  value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, REPORT_CHOICES_MAX);

export const ReportAskDialog = ({ open, busy, onClose, onSend }: {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onSend: (question: string, choices: string[]) => Promise<boolean>;
}) => {
  const t = useTranslations("staff");
  const [question, setQuestion] = useState("");
  const [choices, setChoices] = useState("");
  const parsed = parseChoices(choices);
  const valid = question.trim().length > 0 && parsed.length >= REPORT_CHOICES_MIN;

  const submit = async (): Promise<void> => {
    if (!(await onSend(question.trim(), parsed))) return;

    setQuestion("");
    setChoices("");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (!next && !busy ? onClose() : undefined)}>
      <DialogContent className="gap-4 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("reports-ask")}</DialogTitle>
          <DialogDescription>{t("reports-ask-hint")}</DialogDescription>
        </DialogHeader>
        <Textarea
          value={question}
          maxLength={REPORT_MESSAGE_MAX_LENGTH}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder={t("reports-ask-question")}
          aria-label={t("reports-ask-question")}
          className="min-h-20"
        />
        <Textarea
          value={choices}
          onChange={(event) => setChoices(event.target.value)}
          placeholder={t("reports-ask-choices")}
          aria-label={t("reports-ask-choices")}
          className="min-h-24"
        />
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={onClose}>
            {t("peek-cancel")}
          </Button>
          <Button disabled={busy || !valid} onClick={() => void submit()}>
            {busy ? <Spinner /> : null}
            {t("reports-ask-send")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};