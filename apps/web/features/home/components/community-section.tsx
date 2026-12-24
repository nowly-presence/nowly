import { SplitIntro, SplitSection } from "@/features/home/components/split-section";
import { Link } from "@/i18n/navigation";
import { DISCORD_INVITE_URL } from "@/lib/constants";
import { getDiscordCommunity } from "@/lib/discord";
import { ButtonAnchor } from "@nowly/ui/button-link";
import { RiArrowRightUpLine } from "@nowly/ui/icons";
import { getTranslations } from "next-intl/server";

export const CommunitySection = async () => {
  const [t, community] = await Promise.all([
    getTranslations("community"),
    getDiscordCommunity()
  ]);

  return (
    <SplitSection
      id="community"
      overlay
      media={
        <img
          src="/media/community/discord-3d.svg"
          alt=""
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-[-16rem] w-[38rem] max-w-none -translate-y-1/2 select-none sm:right-[-14rem] sm:w-[46rem] lg:right-auto lg:left-[54%] lg:w-[64vw]"
        />
      }
    >
      <SplitIntro eyebrow={t("eyebrow")} title={t("title")} description={t("description")}>
        <div className="flex flex-wrap items-center gap-3">
          <ButtonAnchor href={DISCORD_INVITE_URL} rel="noreferrer" target="_blank" variant="inverted" size="lg">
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
        <p className="mt-5 text-sm text-muted-foreground">
          {t.rich("support", {
            link: (chunks) => (
              <Link href="/donate" className="underline underline-offset-4 transition-colors hover:text-foreground">
                {chunks}
              </Link>
            )
          })}
        </p>
      </SplitIntro>
    </SplitSection>
  );
};