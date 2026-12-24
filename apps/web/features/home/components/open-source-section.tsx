import { PreviewSurface } from "@/components/preview-surface";
import { SplitIntro, SplitSection } from "@/features/home/components/split-section";
import { docsHref } from "@/features/seo/lib/seo";
import { ButtonAnchor } from "@nowly/ui/button-link";
import { RiArrowRightLine } from "@remixicon/react";
import { getTranslations } from "next-intl/server";

const kw = "text-accent";
const fn = "text-foreground";
const str = "text-foreground/80";
const muted = "text-muted-foreground";

export const OpenSourceSection = async () => {
  const t = await getTranslations("open-source");

  return (
    <SplitSection
      media={
        <PreviewSurface>
          <div className="flex items-center gap-2 border-b border-border px-5 py-3">
            <span className="size-2 rounded-full bg-foreground/20" />
            <span className="size-2 rounded-full bg-foreground/20" />
            <span className="size-2 rounded-full bg-foreground/20" />
            <span className="ml-2 font-mono text-[11px] tracking-wide text-muted-foreground">{t("file")}</span>
          </div>
          <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-[1.7] sm:p-6">
            <code>
              <span className={muted}>{"const "}</span>
              <span className={fn}>presence</span>
              <span className={muted}>{" = "}</span>
              <span className={kw}>new</span>
              <span className={muted}> </span>
              <span className={fn}>Presence</span>
              <span className={muted}>{"()"}</span>
              {"\n\n"}
              <span className={fn}>presence</span>
              <span className={muted}>.</span>
              <span className={fn}>on</span>
              <span className={muted}>{"("}</span>
              <span className={str}>{'"UpdateData"'}</span>
              <span className={muted}>{", async () => {"}</span>
              {"\n"}
              <span className={muted}>{"  await "}</span>
              <span className={fn}>presence</span>
              <span className={muted}>.</span>
              <span className={fn}>setActivity</span>
              <span className={muted}>{"({"}</span>
              {"\n"}
              <span className={fn}>{"    details"}</span>
              <span className={muted}>{": "}</span>
              <span className={fn}>document</span>
              <span className={muted}>.</span>
              <span className={fn}>title</span>
              <span className={muted}>,</span>
              {"\n"}
              <span className={fn}>{"    largeImageKey"}</span>
              <span className={muted}>{": "}</span>
              <span className={fn}>Assets</span>
              <span className={muted}>.</span>
              <span className={fn}>Logo</span>
              <span className={muted}>,</span>
              {"\n"}
              <span className={muted}>{"  })"}</span>
              {"\n"}
              <span className={muted}>{"})"}</span>
            </code>
          </pre>
        </PreviewSurface>
      }
    >
      <SplitIntro eyebrow={t("eyebrow")} title={t("title")} description={t("description")}>
        <ButtonAnchor href={docsHref("/presence-development/creating-your-first-presence")} rel="noreferrer" target="_blank" variant="inverted">
          {t("docs")}
          <RiArrowRightLine data-icon="inline-end" />
        </ButtonAnchor>
      </SplitIntro>
    </SplitSection>
  );
};