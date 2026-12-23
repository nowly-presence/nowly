import { RiEyeLine, RiEyeOffLine, RiLayoutBottomLine } from "@remixicon/react";
import { Dock } from "@/components/shared/dock";
import { DOCK_TAB_ICONS } from "@/components/shared/dock-tab-icons";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { useCosmetics } from "@/hooks/cosmetics-provider";
import { useSeason } from "@/hooks/season-provider";
import { seasonTab } from "@/shared/season-tab";
import { DOCK_TABS, defaultDockLayout, isDefaultDockLayout, normalizeDockLayout, restoreDockLayoutTabs } from "@/shared/dock-layout";
import { Button } from "@/ui/button";
import { Group } from "@/ui/card";
import { FieldRow } from "@/ui/field-row";
import { Section } from "@/ui/section";
import { SettingsIcon } from "@/features/settings/icon";

type DockTabName = (typeof DOCK_TABS)[number];

const ICON_CLASS = "size-[18px] text-muted";

export const NavigationSection = () => {
  const { state, updateSettings } = useExtensionState();
  const { t } = useI18n();
  const { today, seasonal } = useSeason();
  const { developerPreview, owned } = useCosmetics();
  const season = {
    date: today,
    seasonal,
    owned: owned.length,
    preview: developerPreview
  };
  const offered = seasonTab({
    ...season,
    choice: true
  });
  const shown = seasonTab({
    ...season,
    choice: state.settings.adventTab
  });
  const hiddenDockTabs = state.settings.hiddenDockTabs ?? [];
  const defaultDock = hiddenDockTabs.length === 0 && isDefaultDockLayout(normalizeDockLayout(state.settings.dockLayout, DOCK_TABS), DOCK_TABS);

  const setDockTabVisible = (tab: "store" | "creator" | "announcements", visible: boolean) => {
    const hidden = visible ? hiddenDockTabs.filter((value) => value !== tab) : [...new Set([...hiddenDockTabs, tab])];
    void updateSettings({
      hiddenDockTabs: hidden,
      dockLayout: restoreDockLayoutTabs(state.settings.dockLayout, DOCK_TABS)
    });
  };

  const previewTabs = DOCK_TABS.filter((tab) => (tab === "advent" ? Boolean(offered) : true));

  const advent = offered === "calendar" ? "calendar" : "locker";
  const labels: Record<DockTabName, string> = {
    activity: t("nav.activity"),
    store: t("nav.library"),
    announcements: t("nav.announcements"),
    settings: t("nav.settings"),
    creator: t("nav.creator"),
    advent: t(offered === "calendar" ? "nav.advent" : "locker.title")
  };
  const isHidden = (tab: DockTabName) => (tab === "advent" ? shown === null : hiddenDockTabs.includes(tab));
  const items = previewTabs.map((tab) => {
    const toggleable = tab !== "activity" && tab !== "settings";
    const icons = DOCK_TAB_ICONS[tab === "advent" ? advent : tab];

    return {
      value: tab,
      label: labels[tab],
      icon: icons.icon,
      activeIcon: icons.activeIcon,
      dimmed: isHidden(tab),
      hoverIcon: toggleable ? isHidden(tab) ? <RiEyeLine className="size-[18px]" /> : <RiEyeOffLine className="size-[18px]" /> : undefined
    };
  });

  const toggle = (tab: DockTabName) => {
    const visible = isHidden(tab);

    if (tab === "advent") void updateSettings({ adventTab: visible });
    else if (tab === "store" || tab === "creator" || tab === "announcements") setDockTabVisible(tab, visible);
  };

  return (
    <Section title={t("settings.navigation")}>
      <Group>
        <FieldRow
          leading={<SettingsIcon icon={<RiLayoutBottomLine className={ICON_CLASS} />} />}
          title={t("settings.dockLayout")}
          description={t("settings.dockLayoutHint")}
        >
          <Button
            size="sm"
            variant="secondary"
            disabled={defaultDock}
            onClick={() =>
              void updateSettings({
                dockLayout: defaultDockLayout(DOCK_TABS),
                hiddenDockTabs: [],
                adventTab: undefined
              })
            }
          >
            {t("action.reset")}
          </Button>
        </FieldRow>
        <div className="relative px-2 py-4">
          <Dock<DockTabName>
            inline
            label={t("settings.dockLayout")}
            items={items}
            value="activity"
            layout={normalizeDockLayout(state.settings.dockLayout, previewTabs)}
            onLayoutChange={(dockLayout) => void updateSettings({ dockLayout: restoreDockLayoutTabs(dockLayout, DOCK_TABS) })}
            onChange={toggle}
          />
        </div>
      </Group>
    </Section>
  );
};