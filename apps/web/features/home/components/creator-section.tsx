import { ThemedShot } from "@/features/home/components/themed-shot";
import { getTranslations } from "next-intl/server";

export const CreatorSection = async () => {
  const t = await getTranslations("creator-section");

  return (
    <section id="presence-creator" className="home-section-deferred scroll-mt-32 overflow-hidden px-5 sm:scroll-mt-40 sm:px-10">
      <div className="mx-auto grid max-w-[1200px] items-center gap-10 pt-20 sm:gap-12 sm:pt-24 lg:min-h-[460px] lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pt-0">
        <div className="lg:py-24">
          <p className="mb-3 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-accent">{t("eyebrow")}</p>
          <h2 className="text-pretty text-[26px] font-normal leading-tight sm:text-[2.15rem]">{t("title")}</h2>
          <p className="mt-3 max-w-[48ch] text-base leading-relaxed text-muted-foreground sm:text-lg">{t("description")}</p>
        </div>
        <ThemedShot src="https://cdn.nowly.me/assets/presence-creator/presence-creator-cropped" className="aspect-[875/765]" />
      </div>
    </section>
  );
};