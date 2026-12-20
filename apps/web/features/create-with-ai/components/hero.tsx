import { RiCheckLine } from "@nowly/ui/icons";
import { getTranslations } from "next-intl/server";

const STEP_DELAYS = ["1.1s", "2s", "2.9s"];

export const CreateWithAiHero = async () => {
  const t = await getTranslations("aiCreatorPage");

  const steps = t.raw("mock.steps") as string[];

  return (
    <section className="overflow-x-clip px-5 pb-24 pt-28 sm:px-10 sm:pb-28 sm:pt-36 lg:pb-32 lg:pt-40">
      <div className="mx-auto grid w-full max-w-[1280px] items-center gap-14 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-6">
        <div className="max-w-[34rem]">
          <h1 className="text-pretty text-[2.35rem] font-medium leading-[1.06] tracking-tight text-foreground sm:text-[2.85rem] lg:text-[3.35rem]">
            {t("title-before")} <span className="font-bold text-accent">{t("title-accent")}</span>
          </h1>
          <p className="mt-6 max-w-[38ch] text-[1.05rem] leading-[1.55] text-foreground/68 sm:text-lg">
            {t.rich("description", {
              b: (chunks) => <strong className="font-medium text-foreground">{chunks}</strong>
            })}
          </p>
        </div>

        <div className="mx-auto w-full max-w-[28rem] lg:justify-self-center" aria-hidden>
          <div className="rounded-2xl border border-border bg-card p-5 text-sm">
            <div className="flex items-center gap-2.5">
              <span className="flex size-6 items-center justify-center rounded-md bg-accent/12 text-xs font-bold text-accent">C</span>
              <span className="text-base font-medium text-foreground">Claude</span>
            </div>
            <p className="cwai-in mt-4 rounded-xl bg-foreground/[0.07] px-4 py-3 text-foreground" style={{ "--d": "0.2s" } as React.CSSProperties}>
              {t("mock.prompt")}
            </p>
            <ul className="mt-4 space-y-2.5">
              {steps.map((step, index) => (
                <li key={step} className="cwai-in flex items-center gap-2.5 text-foreground/90" style={{ "--d": STEP_DELAYS[index] } as React.CSSProperties}>
                  <RiCheckLine className="size-4 shrink-0 text-accent" />
                  {step}
                </li>
              ))}
            </ul>

            <div
              className="cwai-in relative mt-5 h-[5.5rem] overflow-hidden rounded-[17px] bg-[#050505] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)]"
              style={{ "--d": "2.2s" } as React.CSSProperties}
            >
              <div className="absolute top-1/2 left-4 flex size-14 -translate-y-1/2 items-center justify-center rounded-[11px] bg-white/10 text-xl font-medium text-[#e4f2ff]">
                L
              </div>
              <div className="absolute top-1/2 right-4 left-[5.5rem] -translate-y-1/2">
                <p className="truncate text-[0.8rem] font-medium text-[#e4f2ff]">{t("mock.line1")}</p>
                <p className="mt-1 truncate text-[0.8rem] font-medium text-[#e4f2ff]/70">{t("mock.line2")}</p>
                <div className="mt-3 h-1 overflow-hidden rounded-full bg-[#212121]">
                  <div className="cwai-bar h-full rounded-full bg-[#e4f2ff]" />
                </div>
              </div>
            </div>

            <p className="cwai-in mt-5 text-foreground" style={{ "--d": "3.8s" } as React.CSSProperties}>
              {t("mock.done")}
            </p>
          </div>
          <p className="mt-4 text-center text-sm text-muted-foreground">{t("mock.compatible")}</p>
        </div>
      </div>
    </section>
  );
};