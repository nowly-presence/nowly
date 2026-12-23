import { ContactForm } from "@/features/contact/components/contact-form";
import { DonateHashRedirect } from "@/features/contact/components/donate-hash-redirect";
import { Link } from "@/i18n/navigation";
import { DISCORD_INVITE_URL, PROJECT_REPOSITORY_URL } from "@/lib/constants";
import { Card } from "@nowly/ui";
import { RiArrowRightLine, RiDiscordFill, RiGithubLine, RiMailLine } from "@nowly/ui/icons";
import { getMessages, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

type ChannelKey = "discord" | "email" | "github";

const channels: Array<{
  key: ChannelKey;
  href: string;
  icon: typeof RiDiscordFill;
  external: boolean;
}> = [
  {
    key: "discord",
    href: DISCORD_INVITE_URL,
    icon: RiDiscordFill,
    external: true
  },
  {
    key: "email",
    href: "",
    icon: RiMailLine,
    external: false
  },
  {
    key: "github",
    href: `${PROJECT_REPOSITORY_URL}/issues/new`,
    icon: RiGithubLine,
    external: true
  }
];

const INLINE_LINK = "underline underline-offset-4 transition-colors hover:text-foreground";

export const ContactView = async () => {
  const [t, messages] = await Promise.all([
    getTranslations("contactPage"),
    getMessages()
  ]);

  const email = (
    messages.legal as {
      "publisher-email": string;
    }
  )["publisher-email"];

  const internalLink = (href: string) => (chunks: ReactNode) => (
    <Link href={href} className={INLINE_LINK}>
      {chunks}
    </Link>
  );

  return (
    <div className="pb-24 pt-16 sm:pb-32 sm:pt-24">
      <DonateHashRedirect />
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-10">
        <header className="max-w-2xl">
          <p className="mb-3 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-accent">{t("eyebrow")}</p>
          <h1 className="text-pretty text-[2.2rem] font-medium leading-[1.08] tracking-tight text-foreground sm:text-[2.75rem]">{t("title")}</h1>
          <p className="mt-4 text-[1.05rem] leading-relaxed text-foreground/68">{t("description")}</p>
        </header>

        <Card className="mt-10 max-w-4xl gap-0 py-0">
          <div className="grid lg:grid-cols-[minmax(14rem,0.42fr)_minmax(0,1fr)]">
            <aside className="border-b border-border bg-foreground/[0.025] p-5 sm:p-6 lg:border-r lg:border-b-0">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">{t("channels.title")}</p>
              <ul className="mt-4">
                {channels.map((channel, index) => {
                  const Icon = channel.icon;
                  const href = channel.key === "email" ? `mailto:${email}` : channel.href;

                  return (
                    <li key={channel.key} className={index > 0 ? "mt-4 border-t border-border pt-4" : undefined}>
                      <a
                        href={href}
                        {...(channel.external ? { rel: "noreferrer", target: "_blank" } : {})}
                        className="group flex items-start gap-2.5 -outline-offset-2"
                      >
                        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent/12 text-accent">
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2 text-sm font-medium text-foreground">
                            {t(`channels.${channel.key}.title`)}
                            <RiArrowRightLine className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                            {channel.key === "email"
                              ? t("channels.email.description", { email })
                              : t(`channels.${channel.key}.description`)}
                          </span>
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </aside>

            <div id="contact" className="scroll-mt-32 p-5 sm:p-7">
              <ContactForm />
            </div>
          </div>
        </Card>

        <p className="mt-4 max-w-4xl px-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">{t.rich("privacy", { link: internalLink("/consent") })}</p>
      </div>
    </div>
  );
};