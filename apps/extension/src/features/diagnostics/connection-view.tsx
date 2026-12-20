import { useCallback, useEffect, useState } from "react";
import { RiCheckboxCircleFill, RiCloseCircleFill, RiDownloadLine, RiRefreshLine } from "@remixicon/react";
import type { DiagnosticSnapshot } from "@/background/router/contracts";
import { extensionDetailsUrl, openUrl } from "@/shared/browser-links";
import { HOST_DOWNLOAD_URL } from "@/shared/constants";
import { Button } from "@/ui/button";
import { AccountIdentityRow } from "@/components/shared/account-identity-row";
import { DiscordAccountPicker } from "@/components/shared/discord-account-picker";
import { BackHeader, ScreenBody, ScreenTitle } from "@/components/shared/screen";
import { Group } from "@/ui/card";
import { Frame } from "@/ui/frame";
import { Row } from "@/ui/row";
import { Section } from "@/ui/section";
import type { MessageKey } from "@/hooks/i18n-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { sendMessage } from "@/lib/messages";
import { usePopupMode } from "@/hooks/popup-mode";
import { useNav } from "@/hooks/navigation-provider";
import { connectionOf } from "@/lib/presence-status";
import { discordIpcIssueOf } from "@/shared/discord-ipc-prompt";
import { useExtensionState } from "@/hooks/extension-state-provider";

const CHECKS: {
  key: keyof DiagnosticSnapshot;
  label: MessageKey;
  hint: MessageKey;
}[] = [
  {
    key: "extensionInstalled",
    label: "check.extension",
    hint: "check.extensionHint"
  },
  {
    key: "userScriptsActive",
    label: "check.userScripts",
    hint: "check.userScriptsHint"
  },
  {
    key: "hostDetected",
    label: "check.host",
    hint: "check.hostHint"
  },
  {
    key: "discordConnected",
    label: "check.discord",
    hint: "check.discordHint"
  },
  {
    key: "presenceInstalled",
    label: "check.presence",
    hint: "check.presenceHint"
  }
];

export const ConnectionView = () => {
  const { state, patch } = useExtensionState();
  const { t } = useI18n();
  const { pop, push, setTab } = useNav();
  const popup = usePopupMode();
  const [diagnostic, setDiagnostic] = useState<DiagnosticSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const connection = connectionOf(state.native);
  const profile = state.onboarding.nativeProfile;
  const ipcBlocked = discordIpcIssueOf(state.native).active;

  const load = useCallback(() => {
    void sendMessage("GET_DIAGNOSTIC")
      .then(setDiagnostic)
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const id = window.setInterval(load, 3000);
    return () => window.clearInterval(id);
  }, [load]);

  const reconnect = async () => {
    setBusy(true);

    for (const message of ["CONNECT_NATIVE", "RESTART_NATIVE"] as const) {
      const native = await sendMessage(message).catch(() => null);
      if (native) patch({ native });
    }

    load();
    setBusy(false);
  };

  const fix = (key: keyof DiagnosticSnapshot) => {
    if (key === "userScriptsActive") return (
      <Button size="sm" variant="secondary" onClick={() => openUrl(extensionDetailsUrl({ useFirefoxAddonsPage: true }))}>
        {t("action.open")}
      </Button>
    );
    if (key === "hostDetected") return (
      <Button size="sm" variant="secondary" onClick={() => openUrl(HOST_DOWNLOAD_URL)}>
        {t("action.download")}
      </Button>
    );
    if (key === "discordConnected" && ipcBlocked) return (
      <Button size="sm" variant="secondary" onClick={() => push({ name: "discord-ipc" })}>
        {t("discordIpc.fix")}
      </Button>
    );
    if (key === "presenceInstalled") return (
      <Button size="sm" variant="secondary" onClick={() => setTab("store")}>
        {t("action.browse")}
      </Button>
    );

    return null;
  };

  const versionLabel = state.native.version
    ? t("connection.version", { version: state.native.version })
    : t("connection.detected");
  const updating = state.native.connected && state.native.updateAvailable && Boolean(state.native.latestVersion);
  const accountCount = state.onboarding.nativeAccounts.length;

  const hostRow = (key: keyof DiagnosticSnapshot, ok: boolean) => {
    if (!ok) return null;
    if (key !== "hostDetected") return {};

    return updating
      ? {
          description: t("connection.updateAvailable", { version: state.native.latestVersion ?? "" }),
          trailing: (
            <Button size="sm" icon={<RiDownloadLine className="size-4" />} onClick={() => openUrl(HOST_DOWNLOAD_URL)}>
              {t("connection.update")}
            </Button>
          )
        }
      : { trailing: <span className="text-label-md text-muted">{versionLabel}</span> };
  };

  const checks = (
    <>
      {CHECKS.map((check) => {
        const ok = Boolean(diagnostic?.[check.key]);
        const extra = hostRow(check.key, ok);

        return (
          <Row
            key={check.key}
            align="start"
            leading={ok ? <RiCheckboxCircleFill className="size-5 text-success" /> : <RiCloseCircleFill className="size-5 text-danger" />}
            title={t(check.label)}
            description={ok ? extra?.description : check.key === "discordConnected" && ipcBlocked ? t("discordIpc.checkHint") : t(check.hint)}
            trailing={ok ? extra?.trailing : fix(check.key)}
          />
        );
      })}
      <Row title={t("connection.openLogs")} onClick={() => push({ name: "logs" })} chevron />
    </>
  );

  return (
    <div className="flex min-h-full flex-col">
      <BackHeader onBack={pop} backLabel={t("action.back")} />
      <ScreenBody className="gap-5 pt-1">
        <ScreenTitle title={t("connection.title")} subtitle={t("connection.subtitle")} />

        <Frame
          title={t("discordAccounts.title")}
          description={
            connection === "discord" && profile
              ? t("connection.connectedAs", { username: profile.username })
              : t(`connection.hint.${connection}`)
          }
          padded={false}
          action={
            <Button variant="secondary" size="sm" loading={busy} icon={<RiRefreshLine className="size-4" />} onClick={() => void reconnect()}>
              {connection === "discord" ? t("connection.reconnect") : t("connection.connect")}
            </Button>
          }
          footer={
            <>
              <p className="px-3 pt-2 pb-1.5 text-label-md text-muted">{t("connection.checklist")}</p>
              <div className="divide-y divide-line overflow-hidden rounded-md border border-line bg-surface">{checks}</div>
            </>
          }
          footerPadded={false}
        >
          {connection === "discord" && accountCount > 0 ? (
            <DiscordAccountPicker bare />
          ) : connection === "connecting" || connection === "discord" ? (
            <Row title={t("connection.fetching")} description={t("connection.fetchingHint")} />
          ) : null}
        </Frame>

        {state.account.signedIn && (
          <Section title={t("link.accountTitle")}>
            <Group>
              <AccountIdentityRow user={state.account.user} onClick={popup ? undefined : () => setTab("settings")} />
            </Group>
          </Section>
        )}
      </ScreenBody>
    </div>
  );
};