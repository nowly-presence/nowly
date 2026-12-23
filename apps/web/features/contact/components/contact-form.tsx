"use client";

import { presenceApiBaseUrl } from "@/lib/presence-api-client";
import { Alert, AlertTitle, Button, Input, Label, Textarea } from "@nowly/ui";
import { RiCheckboxCircleLine, RiErrorWarningLine, RiSendPlaneLine } from "@nowly/ui/icons";
import { useTranslations } from "next-intl";
import { useState } from "react";

type FormStatus = "idle" | "sending" | "success" | "error";

const EMPTY_FORM = {
  name: "",
  email: "",
  subject: "",
  message: "",
  website: ""
};

export const ContactForm = () => {
  const t = useTranslations("contactPage.contact");
  const [status, setStatus] = useState<FormStatus>("idle");
  const [form, setForm] = useState(EMPTY_FORM);

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((current) => ({
      ...current,
      [field]: value
    }));
    if (status !== "idle") setStatus("idle");
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("sending");

    try {
      const response = await fetch(`${presenceApiBaseUrl()}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });

      if (!response.ok) throw new Error("contact request failed");

      setForm(EMPTY_FORM);
      setStatus("success");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div>
      <h2 className="text-base font-medium leading-snug text-foreground">{t("title")}</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("description")}</p>
      <p className="mt-3 text-xs text-muted-foreground">{t("required-note")}</p>

      <form onSubmit={onSubmit} className="mt-5 space-y-4">
        <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
          <Input id="contact-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(event) => updateField("website", event.target.value)} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="contact-name">{t("name")}</Label>
            <Input
              id="contact-name"
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              autoComplete="name"
              maxLength={100}
              placeholder={t("name-placeholder")}
              className="h-9"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="contact-email">
              {t("email")}{" "}
              <span aria-hidden="true" className="text-destructive">
                *
              </span>
            </Label>
            <Input
              id="contact-email"
              type="email"
              required
              value={form.email}
              onChange={(event) => updateField("email", event.target.value)}
              autoComplete="email"
              maxLength={254}
              placeholder={t("email-placeholder")}
              className="h-9"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="contact-subject">
            {t("subject")}{" "}
            <span aria-hidden="true" className="text-destructive">
              *
            </span>
          </Label>
          <Input
            id="contact-subject"
            required
            value={form.subject}
            onChange={(event) => updateField("subject", event.target.value)}
            maxLength={160}
            placeholder={t("subject-placeholder")}
            className="h-9"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="contact-message">
            {t("message")}{" "}
            <span aria-hidden="true" className="text-destructive">
              *
            </span>
          </Label>
          <Textarea
            id="contact-message"
            required
            value={form.message}
            onChange={(event) => updateField("message", event.target.value)}
            minLength={10}
            maxLength={5000}
            rows={5}
            placeholder={t("message-placeholder")}
            className="min-h-28 resize-y"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={status === "sending"}>
            <RiSendPlaneLine data-icon="inline-start" />
            {status === "sending" ? t("sending") : t("submit")}
          </Button>
        </div>

        {status === "success" ? (
          <Alert variant="info" role="status">
            <RiCheckboxCircleLine />
            <AlertTitle>{t("success")}</AlertTitle>
          </Alert>
        ) : null}
        {status === "error" ? (
          <Alert variant="destructive">
            <RiErrorWarningLine />
            <AlertTitle>{t("error")}</AlertTitle>
          </Alert>
        ) : null}
      </form>
    </div>
  );
};