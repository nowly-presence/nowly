import { RiEyeLine, RiGamepadLine, RiHeadphoneLine, RiTrophyLine } from "@remixicon/react";
import type { ReactNode } from "react";
import type { MessageKey } from "@/hooks/i18n-provider";
import type { CreatorActivityType } from "@nowly/presence-creator/creator-types";

export const ACTIVITY_TYPES: CreatorActivityType[] = ["watching", "listening", "playing", "competing"];

export const ACTIVITY_META: Record<
  CreatorActivityType,
  {
    label: MessageKey;
    hint: MessageKey;
    icon: ReactNode;
  }
> = {
  watching: {
    label: "activity.type.watching",
    hint: "creator.page.activityWatching",
    icon: <RiEyeLine />
  },
  listening: {
    label: "activity.type.listening",
    hint: "creator.page.activityListening",
    icon: <RiHeadphoneLine />
  },
  playing: {
    label: "activity.type.playing",
    hint: "creator.page.activityPlaying",
    icon: <RiGamepadLine />
  },
  competing: {
    label: "activity.type.competing",
    hint: "creator.page.activityCompeting",
    icon: <RiTrophyLine />
  }
};