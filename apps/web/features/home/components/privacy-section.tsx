import { PreviewSurface } from "@/components/preview-surface";
import { SplitIntro, SplitSection } from "@/features/home/components/split-section";
import { Link } from "@/i18n/navigation";
import { RiBarChartLine, RiLockLine, RiPuzzleLine } from "@remixicon/react";
import { getTranslations } from "next-intl/server";

const icons = [RiLockLine, RiBarChartLine, RiPuzzleLine];

export const PrivacySection = async () => {
  const t = await getTranslations("privacy-section");

  const items = t.raw("items") as Array<{
    title: string;
    description: string;
  }>;

  return (
    <SplitSection
      tone="alt"
      media={
        <PreviewSurface>
          <ul className="divide-y divide-border">
            {items.map((item, index) => {
              const Icon = icons[index] ?? RiLockLine;
              return (
                <li key={item.title} className="flex gap-4 px-5 py-5 sm:px-6">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-accent/12 text-accent">
                    <Icon className="size-5" />
                  </div>
                  <div>
                    <p className="font-medium leading-snug text-foreground">{item.title}</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </PreviewSurface>
      }
    >
      <SplitIntro eyebrow={t("eyebrow")} title={t("title")} description={t("description")}>
        <Link
          href="/privacy"
          className="text-sm text-muted-foreground underline decoration-foreground/20 underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground/50"
        >
          {t("cta")}
        </Link>
      </SplitIntro>
    </SplitSection>
  );
};