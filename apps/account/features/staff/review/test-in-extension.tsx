"use client";

import { Frame } from "@/features/shell/components/frame";
import { ExtensionRequestTimeoutError, requestExtension } from "@nowly/shared/web-bridge";
import { Button } from "@nowly/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";

type TestResult = {
  ok?: boolean;
  error?: string;
};

const REQUEST_TIMEOUT_MS = 20_000;
const SIGN_IN_ERRORS = ["UNAUTHORIZED", "FORBIDDEN"];

export const TestInExtension = ({ id }: {
  id: string;
}) => {
  const t = useTranslations("staff");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const start = async (): Promise<void> => {
    setBusy(true);
    setMessage(null);

    try {
      const result = await requestExtension<TestResult>("TEST_SUBMISSION", { id }, REQUEST_TIMEOUT_MS);

      if (result?.ok) setMessage(t("test-started"));
      else if (result?.error === "USER_SCRIPTS_UNAVAILABLE") setMessage(t("test-user-scripts"));
      else if (result?.error && SIGN_IN_ERRORS.includes(result.error)) setMessage(t("test-sign-in"));
      else setMessage(t("test-error"));
    } catch (failure) {
      setMessage(failure instanceof ExtensionRequestTimeoutError ? t("test-no-extension") : t("test-error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Frame
      title={t("test-title")}
      description={t("test-description")}
      action={
        <Button variant="secondary" disabled={busy} onClick={() => void start()}>
          {t("test-action")}
        </Button>
      }
    >
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
    </Frame>
  );
};