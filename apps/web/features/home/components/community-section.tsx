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
    <section id="community" className="home-section-deferred relative overflow-hidden px-5 py-28 sm:px-10 sm:py-36 lg:py-0">
      <div className="mx-auto grid w-full max-w-300 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-12">
        <div className="max-w-[34rem] lg:py-36">
          <p className="mb-3 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-accent">{t("eyebrow")}</p>
          <h2 className="text-pretty text-[26px] font-normal leading-tight text-foreground sm:text-[2.15rem]">{t("title")}</h2>
          <p className="mt-3 max-w-[44ch] text-base leading-relaxed text-muted-foreground sm:text-lg">{t("description")}</p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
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

          <p className="mt-6 text-sm text-muted-foreground">
            {t.rich("support", {
              link: (chunks) => (
                <Link href="/donate" className="underline underline-offset-4 transition-colors hover:text-foreground">
                  {chunks}
                </Link>
              )
            })}
          </p>
        </div>

        <div aria-hidden className="relative h-[300px] w-full sm:h-[360px] lg:static lg:h-auto">
          <img
            src="/media/community/discord-3d.svg"
            alt=""
            className="pointer-events-none absolute top-1/2 left-[10%] w-[34rem] max-w-none -translate-y-1/2 select-none sm:left-[14%] sm:w-[40rem] lg:left-[54%] lg:w-[64vw]"
          />
        </div>
      </div>
    </section>
  );
};