import { ScreenBody, ScreenTitle } from "@/components/shared/screen";
import { useI18n } from "@/hooks/i18n-provider";
import { AboutSection } from "@/features/settings/sections/about-section";
import { AccountSection } from "@/features/settings/sections/account-section";
import { DeviceDiscordSection } from "@/features/settings/sections/device-discord-section";
import { AdminSection } from "@/features/settings/sections/admin-section";
import { AdvancedSection } from "@/features/settings/sections/advanced-section";
import { AppearanceSection } from "@/features/settings/sections/appearance-section";
import { PrivacySection } from "@/features/settings/sections/privacy-section";
import { ScheduleSection } from "@/features/settings/sections/schedule-section";
import { SharingSection } from "@/features/settings/sections/sharing-section";
import { NavigationSection } from "@/features/settings/sections/navigation-section";

export const SettingsView = () => {
  const { t } = useI18n();
  return (
    <ScreenBody className="[&>section]:snap-start [&>section]:snap-always [&>section]:scroll-mt-6">
      <div className="flex flex-col gap-6 snap-start snap-always scroll-mt-6">
        <ScreenTitle title={t("settings.title")} subtitle={t("settings.description")} />
        <DeviceDiscordSection />
        <AccountSection />
      </div>
      <SharingSection />
      <ScheduleSection />
      <AppearanceSection />
      <NavigationSection />
      <AdminSection />
      <PrivacySection />
      <AdvancedSection />
      <AboutSection />
    </ScreenBody>
  );
};