import { FALLBACK_LOCALE, LOCALE_SHORT_MAP, getValidLocale, type LocaleString } from "@nowly/locales";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { BackToTop } from "./back-to-top";
import { CANARY_ACCENT } from "./brand";
import { FloatingFooterActions } from "./floating-footer-actions";
import { Separator } from "./separator";
import { SocialIcon } from "./social-icon";
import { cn } from "./utils";

const WEB_ORIGIN = "https://nowly.me";
const DOCS_ORIGIN = (process.env.NEXT_PUBLIC_DOCS_BASE_URL || "https://docs.nowly.me").replace(/\/$/, "");
const DISCORD_SITE_URL = "https://discord.com";
const PROJECT_REPOSITORY_URL = "https://github.com/nowly-presence/nowly";
const TWITTER_URL = "https://x.com/nowlyme";
const BLUESKY_URL = "https://bsky.app/profile/nowlyme.bsky.social";
const TIKTOK_URL = "https://www.tiktok.com/@nowlyme";

// Same prefix scheme as each app's own i18n/routing.ts (short codes, default locale unprefixed) -
// duplicated here (not imported) because this is the one piece both apps' routers must agree on
// without this shared component depending on either app's routing config.
const localizedUrl = (origin: string, locale: LocaleString, path: string): string => {
  const prefix = locale === FALLBACK_LOCALE ? "" : `/${LOCALE_SHORT_MAP[locale]}`;
  return `${origin}${prefix}${path}`;
};

export type FooterProps = {
  brand: ReactNode;
  actions?: ReactNode;
};

type FooterIcon = "canary" | "discord" | "github" | "x" | "bluesky" | "tiktok";

type Link = {
  href: string;
  label: string;
  external?: boolean;
  icon?: FooterIcon;
};

const CanaryGlyph = ({ className }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 512 512" fill="none" className={className}>
    <path
      d="M229.697 0.520509C241.708 -1.26889 263.298 1.87257 274.632 5.12537C325.681 19.7802 367.517 55.3199 397.388 97.2049C405.214 108.174 411.781 116.733 418.445 128.667C433.757 156.088 443.475 188.085 434.039 218.944C423.917 252.245 397.32 271.262 365.961 285.042C354.579 290.043 320.977 300.393 316.682 312.768C314.518 325.123 333.322 322.052 339.514 320.948C381.433 313.466 422.458 265.294 465.923 272.828C502.789 279.216 517.736 324.189 510.031 355.797C501.529 390.679 478.599 416.843 448.038 436.162C429.326 447.597 408.249 454.914 386.302 457.599C335.093 463.515 291.389 446.262 251.658 415.739C225.578 395.704 202.207 367.917 221.296 334.78C233.967 313.489 260.803 298.808 284.428 289.92C318.92 276.942 348.002 252.561 322.427 215.635C304.731 191.642 274.218 184.184 246.4 177.775C201.628 167.459 139.654 152.864 133.305 99.717C130.692 77.8442 140.605 54.4977 154.882 37.8827C173.738 15.9377 200.509 3.19116 229.697 0.520509Z"
      fill="currentColor"
    />
    <path
      d="M123.653 155.733C155.003 154.698 171.944 179.109 178.64 205.736C190.099 251.303 168.609 293.712 178.852 339.232C187.09 375.85 209.572 399.136 229.166 429.952C236.764 442.463 243.151 460.319 238.199 474.92C222.93 519.936 165.759 515.35 129.318 505.396C102.168 498.122 73.4098 483.785 51.7411 466.122C21.5348 441.501 3.94173 414.804 0.667686 375.506C-4.70086 311.063 22.818 240.381 64.7385 190.894C79.1553 173.876 100.27 157.489 123.653 155.733Z"
      fill="currentColor"
    />
  </svg>
);

const FooterAnchor = ({ link, className }: { link: Link; className?: string }) => (
  <a
    href={link.href}
    className={cn("group inline-flex items-center transition-colors duration-150 hover:text-foreground focus-visible:text-foreground", className)}
    {...(link.external ? { rel: "noreferrer", target: "_blank" } : {})}
  >
    {link.icon ? (
      <span
        aria-hidden
        className="flex w-0 shrink-0 items-center overflow-hidden opacity-0 transition-all duration-150 group-hover:w-5 group-hover:opacity-100 group-focus-visible:w-5 group-focus-visible:opacity-100"
        style={link.icon === "canary" ? { color: CANARY_ACCENT } : undefined}
      >
        <span className="flex size-3.5 shrink-0 items-center justify-center">
          {link.icon === "canary" ? <CanaryGlyph className="size-3.5" /> : <SocialIcon kind={link.icon} className="size-3.5" />}
        </span>
      </span>
    ) : null}
    <span>{link.label}</span>
  </a>
);

export const Footer = async ({ brand, actions }: FooterProps) => {
  const [requestedLocale, t] = await Promise.all([
    getLocale(),
    getTranslations("footer")
  ]);

  const locale = getValidLocale(requestedLocale);
  const labels = {
    product: t("product"),
    home: t("home"),
    library: t("library"),
    createWithAi: t("create-with-ai"),
    host: t("host"),
    resources: t("resources"),
    docs: t("docs"),
    guides: t("guides"),
    changelog: t("changelog"),
    canary: t("canary"),
    faq: t("faq"),
    status: t("status"),
    branding: t("branding"),
    community: t("community"),
    discord: t("discord"),
    company: t("company"),
    about: t("about"),
    contact: t("contact"),
    donate: t("donate"),
    github: t("github"),
    twitter: t("twitter"),
    bluesky: t("bluesky"),
    tiktok: "TikTok",
    legalNotice: t("legal-notice"),
    cookies: t("cookies"),
    privacy: t("privacy"),
    consent: t("consent"),
    tos: t("tos"),
    tagline: t("tagline"),
    copyright: t("copyright"),
    trademark: t.rich("trademark", {
      inc: (chunks) => (
        <a
          href={DISCORD_SITE_URL}
          rel="noreferrer"
          target="_blank"
          className="underline decoration-foreground/15 underline-offset-4 transition-colors hover:text-muted-foreground"
        >
          {chunks}
        </a>
      )
    })
  };
  const web = (path: string) => localizedUrl(WEB_ORIGIN, locale, path);
  const docs = () => localizedUrl(DOCS_ORIGIN, locale, "/");

  const columns: {
    title: string;
    links: Link[];
  }[] = [
    {
      title: labels.product,
      links: [
        {
          href: web("/"),
          label: labels.home
        },
        {
          href: web("/library"),
          label: labels.library
        },
        {
          href: web("/create-with-ai"),
          label: labels.createWithAi
        },
        {
          href: web("/desktop"),
          label: labels.host
        },
        {
          href: web("/canary"),
          label: labels.canary,
          icon: "canary"
        }
      ]
    },
    {
      title: labels.resources,
      links: [
        {
          href: docs(),
          label: labels.docs
        },
        {
          href: web("/guides"),
          label: labels.guides
        },
        {
          href: web("/faq"),
          label: labels.faq
        },
        {
          href: web("/changelog"),
          label: labels.changelog
        },
        {
          href: web("/status"),
          label: labels.status
        }
      ]
    },
    {
      title: labels.community,
      links: [
        {
          href: web("/discord"),
          label: labels.discord,
          icon: "discord"
        },
        {
          href: PROJECT_REPOSITORY_URL,
          label: labels.github,
          external: true,
          icon: "github"
        },
        {
          href: TWITTER_URL,
          label: labels.twitter,
          external: true,
          icon: "x"
        },
        {
          href: BLUESKY_URL,
          label: labels.bluesky,
          external: true,
          icon: "bluesky"
        },
        {
          href: TIKTOK_URL,
          label: labels.tiktok,
          external: true,
          icon: "tiktok"
        }
      ]
    },
    {
      title: labels.company,
      links: [
        {
          href: web("/about"),
          label: labels.about
        },
        {
          href: web("/contact"),
          label: labels.contact
        },
        {
          href: web("/donate"),
          label: labels.donate
        },
        {
          href: web("/branding"),
          label: labels.branding
        }
      ]
    }
  ];

  const legalLinks: Link[] = [
    {
      href: web("/legal-notice"),
      label: labels.legalNotice
    },
    {
      href: web("/cookies"),
      label: labels.cookies
    },
    {
      href: web("/privacy"),
      label: labels.privacy
    },
    {
      href: web("/consent"),
      label: labels.consent
    },
    {
      href: web("/tos"),
      label: labels.tos
    }
  ];

  return (
    <>
      <BackToTop />
      {actions ? <FloatingFooterActions footerId="site-footer" /> : null}
      <footer id="site-footer" className="relative overflow-hidden border-t border-border/70 px-5 pt-12 pb-8 sm:px-8 lg:px-9">
        <div className="mx-auto max-w-[1280px]">
          <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-xs">
              {brand}
              <p className="mt-3 max-w-56 text-sm leading-relaxed text-muted-foreground">{labels.tagline}</p>
              {actions ? <div className="mt-5 flex items-center gap-2">{actions}</div> : null}
            </div>

            <div className="grid grid-cols-2 gap-x-6 gap-y-9 sm:grid-cols-4 sm:gap-x-8 lg:ml-auto lg:w-[min(100%,48rem)] lg:gap-x-10">
              {columns.map((column) => (
                <div key={column.title} className="min-w-0 text-sm leading-relaxed text-muted-foreground">
                  <p className="text-[0.7rem] font-medium uppercase tracking-[0.16em] text-foreground/70">{column.title}</p>
                  <ul className="mt-3.5 flex flex-col gap-2">
                    {column.links.map((link) => (
                      <li key={link.href}>
                        <FooterAnchor link={link} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <Separator className="mt-14" />
          <div className="mt-5 flex flex-col gap-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <p>{labels.copyright}</p>
              <p className="text-muted-foreground/70">{labels.trademark}</p>
            </div>
            <nav className="flex flex-wrap gap-x-4 gap-y-1 sm:justify-end">
              {legalLinks.map((link) => (
                <FooterAnchor key={link.href} link={link} className="hover:opacity-80" />
              ))}
            </nav>
          </div>
        </div>
      </footer>
    </>
  );
};

export { DISCORD_SITE_URL as FOOTER_DISCORD_SITE_URL };