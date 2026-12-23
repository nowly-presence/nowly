import { SplitIntro, SplitSection } from "@/features/home/components/split-section";
import { LibraryCard } from "@/features/library/components/library-card";
import { getPresenceCatalog } from "@/lib/presence-api";
import { ButtonAnchor } from "@nowly/ui/button-link";
import { SocialIcon } from "@nowly/ui/social-icon";
import { RiArrowRightLine } from "@remixicon/react";
import { getLocale, getTranslations } from "next-intl/server";

// Made-up profile: the card is an illustration of /u/<handle>, never a real account.
const SAMPLE_NAME = "Alex";
const SAMPLE_LINKS = [
  {
    kind: "github",
    label: "GitHub"
  },
  {
    kind: "twitch",
    label: "Twitch"
  },
  {
    kind: "youtube",
    label: "YouTube"
  }
] as const;

export const AccountSection = async () => {
  const [t, profile, locale, catalog] = await Promise.all([
    getTranslations("account-section"),
    getTranslations("profilePage"),
    getLocale(),
    getPresenceCatalog()
  ]);

  const liked = catalog.slice(0, 3);

  return (
    <SplitSection
      reverse
      tone="alt"
      media={
        /* Illustration only: `inert` keeps the real library cards out of the tab order and the accessibility tree. */
        <div inert className="relative w-full pt-7">
          <div className="absolute top-0 right-1 z-10 flex items-center gap-3 rounded-[16px] border border-border bg-card py-3.5 pr-4 pl-5 shadow-[-18px_26px_45px_rgba(0,0,0,0.45)] [transform:perspective(600px)_rotateX(14deg)_rotateY(-28deg)_rotate(5deg)] sm:-right-6">
            <span className="text-sm font-medium text-foreground">{t("toggle")}</span>
            <span className="flex h-6 w-11 shrink-0 items-center justify-end rounded-full bg-accent px-[3px]">
              <span className="size-[18px] rounded-full bg-accent-foreground shadow-md" />
            </span>
          </div>

          <div className="relative h-[430px] overflow-hidden sm:h-[390px] [mask-image:linear-gradient(to_bottom,black_72%,transparent)]">
            <div className="overflow-hidden rounded-[18px] border border-border bg-card">
              <div className="h-20 bg-linear-to-br from-accent/45 via-accent/20 to-secondary" />
              <div className="px-5 pb-5 sm:px-6">
                <div className="relative -mt-8 flex size-16 items-center justify-center rounded-xl border-4 border-card bg-muted text-2xl text-foreground">
                  {SAMPLE_NAME[0]}
                </div>
                <p className="mt-2 text-xl font-semibold leading-tight tracking-tight text-foreground">{SAMPLE_NAME}</p>
                <p className="text-sm text-muted-foreground">{`@${SAMPLE_NAME.toLowerCase()}`}</p>
                <p className="mt-2 text-sm leading-relaxed text-foreground/80">{t("bio")}</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {SAMPLE_LINKS.map((link) => (
                    <li
                      key={link.kind}
                      className="flex items-center gap-2 rounded-xl bg-foreground/[0.06] py-1.5 pr-3.5 pl-3 text-sm font-medium text-foreground"
                    >
                      <SocialIcon kind={link.kind} className="size-4" />
                      {link.label}
                    </li>
                  ))}
                </ul>
              </div>

              {liked.length > 0 ? (
                <div className="px-5 pb-5 sm:px-6">
                  <p className="mb-3 text-base font-medium text-foreground">{profile("liked-title")}</p>
                  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {liked.map((presence) => (
                      <li key={presence.slug} className="max-sm:last:hidden">
                        <LibraryCard presence={presence} locale={locale} />
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            <div className="absolute inset-x-0 bottom-0 h-24 backdrop-blur-[6px] [mask-image:linear-gradient(to_bottom,transparent,black_70%)]" />
          </div>
        </div>
      }
    >
      <SplitIntro eyebrow={t("eyebrow")} title={t("title")} description={t("description")}>
        <ButtonAnchor href="/account" variant="inverted">
          {t("cta")}
          <RiArrowRightLine data-icon="inline-end" />
        </ButtonAnchor>
      </SplitIntro>
    </SplitSection>
  );
};