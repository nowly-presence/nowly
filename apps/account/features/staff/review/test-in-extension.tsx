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

const REQUESTS = {
  test: {
    type: "TEST_SUBMISSION",
    prefix: "test"
  },
  edit: {
    type: "EDIT_SUBMISSION",
    prefix: "edit"
  }
} as const;

export const TestInExtension = ({ id, kind = "test" }: {
  id: string;
  kind?: keyof typeof REQUESTS;
}) => {
  const { type, prefix } = REQUESTS[kind];
  const t = useTranslations("staff");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const start = async (): Promise<void> => {
    setBusy(true);
    setMessage(null);

    try {
      const result = await requestExtension<TestResult>(type, { id }, REQUEST_TIMEOUT_MS);

      if (result?.ok) setMessage(t(`${prefix}-started`));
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
      title={t(`${prefix}-title`)}
      description={t(`${prefix}-description`)}
      action={
        <Button variant="secondary" disabled={busy} onClick={() => void start()}>
          {t(`${prefix}-action`)}
        </Button>
      }
    >
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
    </Frame>
  );
};