import type { ReactNode } from "react";
import { RiBroadcastLine, RiCursorLine, RiEyeLine, RiImageLine, RiText, RiTimerLine } from "@remixicon/react";
import type { CustomActivityDraft } from "@/shared/types";
import type { MessageKey } from "@/hooks/i18n-provider";
import type { CustomActivityErrors, CustomActivityField } from "@/shared/custom-activity";

export const CUSTOM_STEPS = ["text", "images", "time", "buttons", "detection", "review"] as const;

export type CustomStep = (typeof CUSTOM_STEPS)[number];

export const CUSTOM_STEP_META: Record<
  CustomStep,
  {
    icon: ReactNode;
    title: MessageKey;
    description: MessageKey;
  }
> = {
  text: {
    icon: <RiText className="size-5" />,
    title: "custom.editor.textSection",
    description: "custom.step.text.description"
  },
  images: {
    icon: <RiImageLine className="size-5" />,
    title: "custom.editor.imagesSection",
    description: "custom.step.images.description"
  },
  time: {
    icon: <RiTimerLine className="size-5" />,
    title: "custom.editor.timeSection",
    description: "custom.step.time.description"
  },
  buttons: {
    icon: <RiCursorLine className="size-5" />,
    title: "custom.editor.buttonsSection",
    description: "custom.step.buttons.description"
  },
  detection: {
    icon: <RiBroadcastLine className="size-5" />,
    title: "custom.editor.detectionSection",
    description: "custom.step.detection.description"
  },
  review: {
    icon: <RiEyeLine className="size-5" />,
    title: "creator.review.title",
    description: "custom.step.review.description"
  }
};

export const stepOfField = (field: CustomActivityField): CustomStep => {
  if (field === "name" || field === "details" || field === "state") return "text";
  if (field === "countdown") return "time";
  if (field === "detectionUrl" || field === "discordAppId") return "detection";
  if (field.startsWith("button")) return "buttons";

  return "images";
};

export const stepsWithErrors = (errors: CustomActivityErrors): Set<CustomStep> =>
  new Set(Object.keys(errors).map((field) => stepOfField(field as CustomActivityField)));

export type StepState = "toFix" | "empty" | "complete";

export const stepErrorCount = (errors: CustomActivityErrors, step: CustomStep): number =>
  Object.keys(errors).filter((field) => stepOfField(field as CustomActivityField) === step).length;

export const stepState = (draft: CustomActivityDraft, errors: CustomActivityErrors, step: CustomStep): StepState => {
  if (stepErrorCount(errors, step) > 0) return "toFix";
  if (step === "buttons" && draft.buttons.length === 0) return "empty";
  if (step === "detection" && !draft.detectionUrl.trim() && !draft.discordAppId) return "empty";
  if (step === "images" && draft.largeImage.kind === "none" && draft.smallImage.kind === "none") return "empty";

  return "complete";
};