import { useRef, useState } from "react";
import { RiUploadCloud2Line } from "@remixicon/react";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useFeatureReveals } from "@/hooks/feature-reveal-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { useSeason } from "@/hooks/season-provider";
import { sendMessage } from "@/lib/messages";
import { IS_CANARY } from "@/shared/brand";
import { API_BASE_URL } from "@/shared/constants";
import { DISCORD_PROMPT_KEY } from "@/shared/discord-prompt";
import { saveReviewPrompt } from "@/shared/review-prompt";
import { isSeasonOverride, saveSeasonOverride } from "@/shared/seasonal-themes";
import { bytesToBase64 } from "@/shared/zip-bytes";
import { Button } from "@/ui/button";
import { FieldRow } from "@/ui/field-row";
import { Input } from "@/ui/input";
import { Row, SwitchRow } from "@/ui/row";
import { Select } from "@/ui/select";
import { Sheet } from "@/ui/sheet";
import { useToast } from "@/ui/toast";

const HTTP_URL = /^https?:\/\/.+/;
const SEASON_AUTO = "auto";

export const DeveloperTools = () => {
  const { state, refresh, updateSettings } = useExtensionState();
  const { t } = useI18n();
  const { push } = useNav();
  const { toast } = useToast();
  const { override } = useSeason();
  const reveals = useFeatureReveals();
  const [apiDraft, setApiDraft] = useState(state.settings.customApiBaseUrl ?? "");
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState<"zip" | "updates" | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const saveApi = async () => {
    const value = apiDraft.trim();

    if (value && !HTTP_URL.test(value)) {
      toast(t("error.invalidUrl"), "error");
      return;
    }

    await updateSettings({ customApiBaseUrl: value || undefined });
    toast(t("toast.saved"));
  };

  const installZip = async (file: File) => {
    setBusy("zip");
    const bytes = bytesToBase64(new Uint8Array(await file.arrayBuffer()));
    const result = await sendMessage("INSTALL_LOCAL_PRESENCE_ZIP", {
      fileName: file.name,
      bytes
    });
    setBusy(null);
    await refresh.presences();
    if (result.ok) toast(t("toast.installed", { name: result.slug ?? file.name }));
    else toast(`${t("error.generic")} (${result.error})`, "error");
  };

  const checkUpdates = async () => {
    setBusy("updates");
    await refresh.updates();
    setBusy(null);
    toast(t("toast.updatesChecked"), "info");
  };

  const replayOnboarding = () =>
    void sendMessage("SET_ONBOARDING", {
      onboardingCompleted: false,
      devReplayOnboarding: true
    }).then(() => refresh.onboarding());

  const resetLocal = async () => {
    setConfirmReset(false);
    await sendMessage("RESET_LOCAL_DATA");
  };

  return (
    <>
      <FieldRow title={t("settings.customApi")} layout="stacked" controlClassName="flex gap-2">
        <div className="flex-1">
          <Input
            value={apiDraft}
            onChange={(event) => setApiDraft(event.target.value)}
            placeholder={API_BASE_URL}
            aria-label={t("settings.customApi")}
            spellCheck={false}
          />
        </div>
        <Button variant="secondary" onClick={() => void saveApi()}>
          {t("action.save")}
        </Button>
      </FieldRow>
      <Row title={t("settings.logs")} onClick={() => push({ name: "logs" })} chevron />
      <Row
        title={t("settings.checkUpdates")}
        trailing={
          <Button size="sm" variant="secondary" loading={busy === "updates"} onClick={() => void checkUpdates()}>
            {t("action.check")}
          </Button>
        }
      />
      {IS_CANARY && (
        <Row
          title={t("settings.localZip")}
          description={t("settings.localZipHint")}
          trailing={
            <>
              <input
                ref={fileRef}
                type="file"
                accept=".zip"
                className="hidden"
                onChange={(event) => event.target.files?.[0] && void installZip(event.target.files[0])}
              />
              <Button size="sm" variant="secondary" loading={busy === "zip"} icon={<RiUploadCloud2Line />} onClick={() => fileRef.current?.click()}>
                {t("action.import")}
              </Button>
            </>
          }
        />
      )}
      {IS_CANARY && (
        <>
          <SwitchRow
            title={t("settings.canaryStableBrand")}
            description={t("settings.canaryStableBrandHint")}
            checked={state.settings.canaryShowStableBrand === true}
            label={t("settings.canaryStableBrand")}
            onChange={(checked) => void updateSettings({ canaryShowStableBrand: checked })}
          />
          <FieldRow title={t("settings.forceSeason")} controlClassName="w-44">
            <Select
              aria-label={t("settings.forceSeason")}
              value={override ?? SEASON_AUTO}
              onChange={(value) => void saveSeasonOverride(isSeasonOverride(value) ? value : null)}
              options={[
                {
                  value: SEASON_AUTO,
                  label: t("settings.seasonAuto")
                },
                {
                  value: "winter",
                  label: t("settings.seasonWinter")
                },
                {
                  value: "none",
                  label: t("settings.seasonNone")
                }
              ]}
            />
          </FieldRow>
          <Row
            title={t("settings.resetLocal")}
            description={t("settings.resetLocalHint")}
            trailing={
              <Button size="sm" variant="destructive" onClick={() => setConfirmReset(true)}>
                {t("action.reset")}
              </Button>
            }
          />
          <Row
            title={t("settings.replayReveals")}
            description={t("settings.replayRevealsHint")}
            trailing={
              <Button size="sm" variant="secondary" onClick={reveals.replay}>
                {t("action.replay")}
              </Button>
            }
          />
        </>
      )}
      <Row
        title={t("settings.replayReview")}
        trailing={
          <Button size="sm" variant="secondary" onClick={() => void saveReviewPrompt({ firstSeenAt: 0 })}>
            {t("action.replay")}
          </Button>
        }
      />
      <Row
        title={t("settings.replayDiscord")}
        trailing={
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              void chrome.storage.local.set({ [DISCORD_PROMPT_KEY]: null }).then(() =>
                saveReviewPrompt({
                  firstSeenAt: 0,
                  dismissedAt: 1
                })
              )
            }
          >
            {t("action.replay")}
          </Button>
        }
      />
      <Row
        title={t("settings.replayOnboarding")}
        trailing={
          <Button size="sm" variant="secondary" onClick={replayOnboarding}>
            {t("action.replay")}
          </Button>
        }
      />
      <Sheet
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title={t("settings.resetLocalTitle")}
        description={t("settings.resetLocalDescription")}
        closeLabel={t("action.close")}
        footer={
          <>
            <Button variant="secondary" className="flex-1" onClick={() => setConfirmReset(false)}>
              {t("action.cancel")}
            </Button>
            <Button variant="destructive" className="flex-1" onClick={() => void resetLocal()}>
              {t("action.reset")}
            </Button>
          </>
        }
      />
    </>
  );
};