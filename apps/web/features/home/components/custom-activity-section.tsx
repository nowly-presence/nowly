import { SplitIntro, SplitSection } from "@/features/home/components/split-section";
import { ThemedShot } from "@/features/home/components/themed-shot";
import { getTranslations } from "next-intl/server";

export const CustomActivitySection = async () => {
  const t = await getTranslations("custom-activity-section");

  return (
    <SplitSection
      id="custom-activity"
      className="scroll-mt-32 sm:scroll-mt-40"
      media={<ThemedShot src="https://cdn.nowly.me/assets/custom-activity/custom-activity" className="aspect-[936/1155]" />}
    >
      <SplitIntro eyebrow={t("eyebrow")} title={t("title")} description={t("description")} />
    </SplitSection>
  );
};