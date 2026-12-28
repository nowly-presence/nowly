import { useCallback, useRef, useState } from "react";
import { RiDiscordFill, RiHeart3Line } from "@remixicon/react";
import { domAnimation, LazyMotion, m } from "motion/react";
import { CostumedNolo } from "@/components/shared/nolo-costumed";
import { LikeIcon } from "@/components/shared/like-icon";
import { useI18n } from "@/hooks/i18n-provider";
import { useSeason } from "@/hooks/season-provider";
import { NEW_YEAR_YEAR } from "@/shared/new-year";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { StreamingText } from "@/ui/streaming-text";

const ENTER = {
  type: "spring",
  stiffness: 300,
  damping: 28
} as const;
const MESSAGE_CHAR_DELAY_MS = 12;

export const NewYearMessage = ({ message, onStreamed, onDiscord, onDonate }: {
  message: string;
  onStreamed: () => void;
  onDiscord: () => void;
  onDonate: () => void;
}) => {
  const { t } = useI18n();
  const { season } = useSeason();
  const [opened, setOpened] = useState(false);
  const [streamed, setStreamed] = useState(false);
  const streamedRef = useRef(false);
  const talking = opened && !streamed;

  const finish = useCallback(() => {
    if (streamedRef.current) return;

    streamedRef.current = true;
    setStreamed(true);
    onStreamed();
  }, [onStreamed]);

  return (
    <LazyMotion features={domAnimation} strict>
      <div className="flex w-full flex-col items-start gap-5">
        <m.div
          className="flex w-full flex-col gap-4"
          initial={{
            opacity: 0,
            y: 18
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          transition={{
            ...ENTER,
            delay: 0.1
          }}
          onAnimationComplete={() => setOpened(true)}
        >
          <Badge tone="primary" className="self-start">
            {NEW_YEAR_YEAR}
          </Badge>
          <h1 id="new-year-title" className="text-headline-md font-bold tracking-[-0.03em] text-balance text-on-tertiary">
            {t("newYear.title")}
          </h1>
          <p className="text-body-md text-on-tertiary/85 [&>span>span.opacity-0[aria-hidden]]:hidden" aria-live="polite">
            <StreamingText text={message} play={opened} charDelayMs={MESSAGE_CHAR_DELAY_MS} onDone={finish} />
            {streamed && <LikeIcon className="ml-1 inline-block h-5 w-auto align-middle text-primary animate-enter" />}
          </p>
          {streamed && (
            <div className="flex w-full flex-col gap-2 pt-1">
              <Button className="w-full" icon={<RiDiscordFill />} onClick={onDiscord}>
                {t("newYear.joinDiscord")}
              </Button>
              <Button
                variant="secondary"
                className="w-full border-on-tertiary/25 text-on-tertiary hover:bg-on-tertiary/10"
                icon={<RiHeart3Line />}
                onClick={onDonate}
              >
                {t("newYear.donate")}
              </Button>
            </div>
          )}
        </m.div>
        <m.div
          className="pl-1"
          initial={{
            opacity: 0,
            y: 40,
            scale: 0.6
          }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1
          }}
          transition={{
            type: "spring",
            stiffness: 300,
            damping: 18
          }}
        >
          <CostumedNolo costume={season} size={64} gaze="up" talking={talking} />
        </m.div>
      </div>
    </LazyMotion>
  );
};