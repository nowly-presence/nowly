import { CreateWithAiHero } from "@/features/create-with-ai/components/hero";
import { CtaSection } from "@/features/home/components/cta-section";
import { homeSectionAltClass, SectionHeading } from "@/features/home/components/section-heading";
import { cn } from "@nowly/ui/utils";
import { RiCheckLine, RiCloudLine, RiComputerLine, RiLockLine, RiShieldCheckLine } from "@nowly/ui/icons";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

type Item = {
  title: string;
  text: string;
  badge: string;
};

const connectIcons = [RiCloudLine, RiComputerLine];

const bold = (chunks: ReactNode) => <strong className="font-medium text-foreground">{chunks}</strong>;

const eyebrowClass = "mb-3 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-accent";
const titleClass = "text-pretty text-[26px] font-normal leading-tight sm:text-[2.15rem]";
const descriptionClass = "mt-3 max-w-[48ch] text-base leading-relaxed text-muted-foreground sm:text-lg";
const splitClass = "mx-auto grid max-w-[1200px] items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-20";

export const CreateWithAiView = async () => {
  const t = await getTranslations("aiCreatorPage");

  const steps = t.raw("how.items") as Item[];
  const connect = t.raw("connect.items") as Item[];

  return (
    <>
      <CreateWithAiHero />

      <section className={cn("home-section-deferred px-5 py-28 sm:px-10 sm:py-36", homeSectionAltClass)}>
        <SectionHeading eyebrow={t("how.eyebrow")} title={t("how.title")} description={t("how.description")} />
        <div className="mx-auto mt-12 grid max-w-[1200px] gap-5 md:grid-cols-3">
          {steps.map((item, index) => (
            <article key={item.title} className="relative min-h-[190px] overflow-hidden rounded-[14px] bg-cta-surface p-5 text-cta-ink">
              <span className="pointer-events-none absolute bottom-0 left-0 origin-bottom-left translate-x-[-38px] translate-y-[42px] select-none text-[260px] font-black leading-none lining-nums text-cta-ink/12">
                {index + 1}
              </span>
              <div className="relative z-10 flex h-full min-h-[150px] flex-col pl-[84px]">
                <h3 className="text-[1.05rem] font-semibold leading-tight">{item.title}</h3>
                <p className="mt-2 max-w-[36ch] text-sm leading-snug text-cta-muted [&_strong]:font-medium [&_strong]:text-cta-ink">
                  {t.rich(`how.items.${index}.text`, {
                    b: (chunks) => <strong>{chunks}</strong>
                  })}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="home-section-deferred px-5 py-28 sm:px-10 sm:py-36">
        <div className={splitClass}>
          <div>
            <p className={eyebrowClass}>{t("see.eyebrow")}</p>
            <h2 className={titleClass}>{t("see.title")}</h2>
            <p className={descriptionClass}>{t.rich("see.description", { b: bold })}</p>
          </div>
          <div className="relative w-full max-w-[26rem] justify-self-center overflow-hidden rounded-2xl border border-border bg-card" aria-hidden>
            <div className="flex items-center gap-1.5 border-b border-border px-4 py-2.5">
              <span className="size-2.5 rounded-full bg-foreground/15" />
              <span className="size-2.5 rounded-full bg-foreground/15" />
              <span className="size-2.5 rounded-full bg-foreground/15" />
              <span className="ml-3 rounded-md bg-foreground/[0.06] px-2.5 py-0.5 text-xs text-muted-foreground">lego.com</span>
            </div>
            <div className="space-y-4 p-5">
              <div className="h-24 rounded-xl bg-foreground/[0.06]" />
              <div className="relative">
                <span className="inline-block rounded-md px-2 py-1 text-lg font-medium text-foreground outline-2 outline-offset-2 outline-accent">
                  Millennium Falcon
                </span>
                <span className="absolute -top-2 left-2 -translate-y-full rounded bg-accent px-1.5 py-0.5 font-mono text-[0.65rem] text-accent-foreground">
                  h1.product-title
                </span>
              </div>
              <div className="h-2.5 w-2/3 rounded-full bg-foreground/10" />
              <div className="inline-flex items-center gap-1 rounded-full bg-accent/12 px-2.5 py-1 text-xs font-medium text-accent">
                <RiCheckLine className="size-3.5" />
                {t("mock.tested")}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={cn("home-section-deferred px-5 py-28 sm:px-10 sm:py-36", homeSectionAltClass)}>
        <div className={splitClass}>
          <div
            className="w-full max-w-[26rem] justify-self-center rounded-2xl border border-border bg-card p-5 text-sm lg:order-first lg:justify-self-start"
            aria-hidden
          >
            <p className="text-xs text-muted-foreground">{t("control.field")}</p>
            <p className="mt-1.5 rounded-lg bg-foreground/[0.06] px-3 py-2 text-base font-medium text-foreground outline-2 outline-offset-2 outline-accent">
              LEGO
            </p>
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <RiLockLine className="size-3.5" />
                {t("control.only")}
              </span>
              <span className="rounded-lg bg-foreground/[0.08] px-3.5 py-1.5 text-xs font-medium text-foreground/40">{t("control.publish")}</span>
            </div>
          </div>
          <div className="lg:order-last">
            <p className={eyebrowClass}>{t("control.eyebrow")}</p>
            <h2 className={titleClass}>{t("control.title")}</h2>
            <p className={descriptionClass}>{t.rich("control.description", { b: bold })}</p>
          </div>
        </div>
      </section>

      <section className="home-section-deferred px-5 py-28 sm:px-10 sm:py-36">
        <div className="mx-auto grid w-full max-w-[1200px] items-start gap-10">
          <div>
            <p className={eyebrowClass}>{t("connect.eyebrow")}</p>
            <h2 className={cn(titleClass, "text-foreground")}>{t("connect.title")}</h2>
            <p className="mt-2 text-base leading-relaxed text-muted-foreground sm:text-lg">{t("connect.description")}</p>
          </div>
          <div>
            <div className="grid gap-5 md:grid-cols-2">
              {connect.map((item, index) => {
                const Icon = connectIcons[index];
                return (
                  <article key={item.title} className="flex flex-col rounded-[16px] bg-foreground/4 p-6 shadow-[0_0_0_1px_rgba(228,242,255,0.06)]">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex size-10 items-center justify-center rounded-[10px] bg-accent/12 text-accent">
                        <Icon className="size-5" />
                      </div>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-xs font-medium",
                          index === 0 ? "bg-accent/12 text-accent" : "bg-foreground/8 text-muted-foreground"
                        )}
                      >
                        {item.badge}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-medium leading-snug text-foreground">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.rich(`connect.items.${index}.text`, { b: bold })}</p>
                  </article>
                );
              })}
            </div>
            <p className="mt-5 flex items-start gap-2.5 px-1 text-sm leading-relaxed text-muted-foreground">
              <RiShieldCheckLine className="mt-0.5 size-4 shrink-0 text-accent" />
              <span>{t.rich("connect.privacy", { b: bold })}</span>
            </p>
          </div>
        </div>
      </section>

      <CtaSection title={t("cta.title")} />
    </>
  );
};