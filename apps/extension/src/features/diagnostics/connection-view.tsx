import { useCallback, useEffect, useState } from "react";
import { RiCheckboxCircleFill, RiCloseCircleFill, RiComputerLine, RiDownloadLine, RiFileList3Line, RiRefreshLine } from "@remixicon/react";
import type { DiagnosticSnapshot } from "@/background/router/contracts";
import { extensionDetailsUrl, openUrl } from "@/shared/browser-links";
import { HOST_DOWNLOAD_URL } from "@/shared/constants";
import { Button } from "@/ui/button";
import { LiveDot } from "@/ui/live-dot";
import { AccountIdentityRow } from "@/components/shared/account-identity-row";
import { DiscordAccountPicker } from "@/components/shared/discord-account-picker";
import { DiscordAvatar } from "@/components/shared/discord-avatar";
import { BackHeader, ScreenBody } from "@/components/shared/screen";
import { Card, Group } from "@/ui/card";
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

  return (
    <div className="flex min-h-full flex-col">
      <BackHeader title={t("connection.title")} onBack={pop} backLabel={t("action.back")} />
      <ScreenBody className="pt-1">
        <Section title={t("link.deviceTitle")}>
          <Card className="flex flex-col gap-4 p-4">
            <div className="flex items-center gap-3">
              <DiscordAvatar profile={connection === "discord" ? profile : null} size={44} />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-label-lg font-medium">
                  {connection === "discord" && profile ? (profile.globalName ?? profile.username) : t(`connection.state.${connection}`)}
                </span>
                <span className="flex items-center gap-1.5 truncate text-label-md text-muted">
                  {connection === "discord" ? (
                    <>
                      <LiveDot pulse={false} />
                      {profile
                        ? t("connection.connectedAs", { username: profile.username })
                        : t("connection.state.discord")}
                    </>
                  ) : (
                    t(`connection.hint.${connection}`)
                  )}
                </span>
              </div>
            </div>
            <Button variant="secondary" size="sm" loading={busy} icon={<RiRefreshLine />} onClick={() => void reconnect()}>
              {t("connection.reconnect")}
            </Button>
          </Card>
        </Section>

        {connection === "discord" && state.onboarding.nativeAccounts.length > 1 && (
          <Section title={t("discordAccounts.title")}>
            <DiscordAccountPicker />
          </Section>
        )}

        {state.account.signedIn && (
          <Section title={t("link.accountTitle")}>
            <Group>
              <AccountIdentityRow user={state.account.user} onClick={popup ? undefined : () => setTab("settings")} />
            </Group>
          </Section>
        )}

        <Section title={t("connection.desktop")}>
          <Group>
            <Row
              leading={<RiComputerLine className="size-[18px] text-muted" />}
              title={t("connection.desktopApp")}
              description={state.native.connected ? versionLabel : t("connection.notDetected")}
              trailing={
                state.native.connected ? (
                  <RiCheckboxCircleFill className="size-5 text-success" />
                ) : (
                  <Button size="sm" icon={<RiDownloadLine />} onClick={() => openUrl(HOST_DOWNLOAD_URL)}>
                    {t("action.download")}
                  </Button>
                )
              }
            />
            {state.native.connected && state.native.updateAvailable && state.native.latestVersion ? (
              <Row
                title={t("connection.updateAvailable", { version: state.native.latestVersion })}
                trailing={
                  <Button size="sm" icon={<RiDownloadLine className="size-4" />} onClick={() => openUrl(HOST_DOWNLOAD_URL)}>
                    {t("action.download")}
                  </Button>
                }
              />
            ) : null}
            <Row title={t("connection.status")} trailing={<span className="max-w-48 truncate text-label-md text-muted">{state.native.status}</span>} />
          </Group>
        </Section>

        <Frame
          title={t("connection.checklist")}
          description={t("connection.checklistHint")}
          padded={false}
          action={
            <Button variant="secondary" size="sm" icon={<RiFileList3Line />} onClick={() => push({ name: "logs" })}>
              {t("connection.openLogs")}
            </Button>
          }
        >
          {CHECKS.map((check) => {
            const ok = diagnostic?.[check.key];
            return (
              <Row
                key={check.key}
                align="start"
                leading={ok ? <RiCheckboxCircleFill className="size-5 text-success" /> : <RiCloseCircleFill className="size-5 text-danger" />}
                title={t(check.label)}
                description={ok ? undefined : check.key === "discordConnected" && ipcBlocked ? t("discordIpc.checkHint") : t(check.hint)}
                trailing={!ok && fix(check.key)}
              />
            );
          })}
        </Frame>
      </ScreenBody>
    </div>
  );
};