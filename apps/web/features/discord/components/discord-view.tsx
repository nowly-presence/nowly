import { DISCORD_INVITE_URL } from "@/lib/constants";
import { getDiscordCommunity } from "@/lib/discord";
import { ButtonAnchor } from "@nowly/ui/button-link";
import { RiArrowRightUpLine, RiDiscordFill } from "@nowly/ui/icons";
import { getTranslations } from "next-intl/server";

export const DiscordView = async () => {
  const [t, community] = await Promise.all([
    getTranslations("discordPage"),
    getDiscordCommunity()
  ]);

  return (
    <div className="pb-24 pt-16 sm:pb-32 sm:pt-24">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-10">
        <header className="max-w-2xl">
          <p className="mb-3 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-accent">{t("eyebrow")}</p>
          <h1 className="text-pretty text-[2.2rem] font-medium leading-[1.08] tracking-tight text-foreground sm:text-[2.75rem]">{t("title")}</h1>
          <p className="mt-4 text-[1.05rem] leading-relaxed text-foreground/68">{t("description")}</p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonAnchor href={DISCORD_INVITE_URL} rel="noreferrer" target="_blank" variant="inverted" size="lg">
              <RiDiscordFill data-icon="inline-start" />
              {t("cta")}
              <RiArrowRightUpLine data-icon="inline-end" />
            </ButtonAnchor>
            {community.members || community.online ? (
              <div className="inline-flex h-10 items-center gap-3 rounded-[10px] border border-border bg-foreground/4 px-3.5 text-sm text-foreground/80">
                {community.members ? <span>{t("members", { count: community.members })}</span> : null}
                {community.members && community.online ? <span aria-hidden className="h-4 w-px bg-border" /> : null}
                {community.online ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden className="size-1.5 rounded-full bg-success" />
                    {t("online", { count: community.online })}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        </header>
      </div>
    </div>
  );
};