import { GITHUB_SPONSORS_URL, KOFI_URL } from "@/lib/constants";
import { Card, CardContent, CardDescription, CardTitle } from "@nowly/ui";
import { ButtonAnchor } from "@nowly/ui/button-link";
import { RiArrowRightUpLine, RiCodeSSlashLine, RiCupLine, RiGithubLine, RiGlobalLine, RiHeart3Line, RiServerLine, RiShieldCheckLine } from "@nowly/ui/icons";
import { getTranslations } from "next-intl/server";

type FundItem = {
  title: string;
  description: string;
};

const fundIcons = [RiServerLine, RiGlobalLine, RiCodeSSlashLine, RiShieldCheckLine];

export const DonateView = async () => {
  const t = await getTranslations("donatePage");

  const items = t.raw("where.items") as FundItem[];

  return (
    <div className="pb-24 pt-16 sm:pb-32 sm:pt-24">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-10">
        <section className="mx-auto max-w-2xl text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-[14px] bg-accent/12 text-accent">
            <RiHeart3Line className="size-5" />
          </div>
          <h1 className="mt-5 text-pretty text-[2.4rem] font-medium leading-[1.06] tracking-tight text-foreground sm:text-[3.2rem]">{t("title")}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-[1.05rem] leading-relaxed text-foreground/68 sm:text-lg">{t("description")}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <ButtonAnchor href={KOFI_URL} rel="noreferrer" target="_blank" variant="inverted" size="lg">
              <RiCupLine data-icon="inline-start" />
              Ko-fi
              <RiArrowRightUpLine data-icon="inline-end" />
            </ButtonAnchor>
            <ButtonAnchor href={GITHUB_SPONSORS_URL} rel="noreferrer" target="_blank" variant="outline" size="lg">
              <RiGithubLine data-icon="inline-start" />
              GitHub Sponsors
              <RiArrowRightUpLine data-icon="inline-end" />
            </ButtonAnchor>
          </div>
        </section>

        <section className="mt-20 sm:mt-28">
          <div className="max-w-2xl">
            <h2 className="text-pretty text-[1.6rem] font-medium leading-tight tracking-tight text-foreground sm:text-[1.9rem]">{t("where.title")}</h2>
            <p className="mt-3 text-[1.02rem] leading-relaxed text-foreground/68">{t("where.description")}</p>
          </div>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item, index) => {
              const Icon = fundIcons[index] ?? RiHeart3Line;
              return (
                <li key={item.title}>
                  <Card size="sm" className="h-full bg-foreground/[0.03]">
                    <CardContent>
                      <div className="flex size-9 items-center justify-center rounded-[10px] bg-accent/12 text-accent">
                        <Icon className="size-4.5" />
                      </div>
                      <CardTitle className="mt-4">{item.title}</CardTitle>
                      <CardDescription className="mt-1.5">{item.description}</CardDescription>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
};