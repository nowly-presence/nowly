import { SplitIntro, SplitSection } from "@/features/home/components/split-section";
import { ThemedShot } from "@/features/home/components/themed-shot";
import { getTranslations } from "next-intl/server";

export const CreatorSection = async () => {
  const t = await getTranslations("creator-section");

  return (
    <SplitSection
      id="presence-creator"
      className="scroll-mt-32 sm:scroll-mt-40"
      media={<ThemedShot src="https://cdn.nowly.me/assets/presence-creator/presence-creator" className="aspect-[875/1209]" />}
    >
      <SplitIntro eyebrow={t("eyebrow")} title={t("title")} description={t("description")} />
    </SplitSection>
  );
};