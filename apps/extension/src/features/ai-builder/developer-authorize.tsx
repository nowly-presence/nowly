import { RiArrowRightLine, RiEditLine, RiFileList3Line, RiGlobalLine, RiRobot2Line, RiShieldCheckLine, type RemixiconComponentType } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { brandIcon } from "@/shared/brand";
import { aiSession, useAiSession, type AiScopeId } from "@/features/ai-builder/session";
import type { AiScopes } from "@/shared/builder/session";
import { Button } from "@/ui/button";
import { Card } from "@/ui/card";
import { IconTile } from "@/ui/icon-tile";
import type { ReactNode } from "react";

const ALL_SCOPES: AiScopes = {
  list: true,
  edit: true,
  page: true
};

const SCOPE_ORDER: AiScopeId[] = ["list", "edit", "page"];

const SCOPE_ICONS: Record<AiScopeId, RemixiconComponentType> = {
  list: RiFileList3Line,
  edit: RiEditLine,
  page: RiGlobalLine
};

const Tile = ({ children }: { children: ReactNode }) => (
  <div className="flex size-14 items-center justify-center rounded-xl bg-hover p-1.5 ring-1 ring-line">
    <div className="flex size-full items-center justify-center rounded-md bg-surface">{children}</div>
  </div>
);

export const DeveloperAuthorize = () => {
  const { t } = useI18n();
  const session = useAiSession();

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col px-5 py-16">
      <Card className="flex flex-col gap-6 p-6">
        <div className="flex items-center justify-center gap-3">
          <Tile>
            <img src={brandIcon("blue")} alt="Nowly" width={28} height={28} className="size-7 rounded-md" />
          </Tile>
          <RiArrowRightLine className="size-4 text-muted" aria-hidden />
          <Tile>
            <RiRobot2Line className="size-6 text-ink" />
          </Tile>
        </div>

        <header className="flex flex-col gap-2 text-center">
          <h1 className="text-headline-sm font-medium tracking-[-0.3px] text-ink">{t("ai.auth.title")}</h1>
          <p className="text-body-sm text-muted">{t("ai.auth.text", { client: session.client })}</p>
        </header>

        <ul className="flex flex-col gap-3.5 rounded-md p-4 ring-1 ring-line">
          {SCOPE_ORDER.map((id) => {
            const Icon = SCOPE_ICONS[id];

            return (
              <li key={id} className="flex items-center gap-3">
                <IconTile icon={<Icon className="size-4 text-muted" />} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-body-sm text-ink">{t(`ai.scope.${id}.title`)}</span>
                  {id === "page" && <span className="text-label-sm text-muted">{t("ai.scope.page.hint")}</span>}
                </div>
              </li>
            );
          })}
          <li className="flex items-center gap-3">
            <IconTile icon={<RiShieldCheckLine className="size-4 text-muted" />} />
            <span className="text-body-sm text-ink">{t("ai.guard.text")}</span>
          </li>
        </ul>

        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={aiSession.deny}>
            {t("ai.auth.deny")}
          </Button>
          <Button className="flex-1" onClick={() => aiSession.allow(ALL_SCOPES)}>
            {t("ai.auth.allow")}
          </Button>
        </div>
      </Card>
    </div>
  );
};