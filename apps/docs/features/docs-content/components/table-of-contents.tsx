"use client";

import { RiCloseLine, RiNodeTree } from "@nowly/ui/icons";
import type { TocItem } from "@/features/docs-content/lib/types";
import { cn } from "@nowly/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState, type FC } from "react";

type TableOfContentsProps = {
  items: TocItem[];
};

export const TableOfContents: FC<TableOfContentsProps> = ({ items }) => {
  const t = useTranslations("docs");
  const [activeId, setActiveId] = useState<string>("");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      {
        rootMargin: "-64px 0px -60% 0px",
        threshold: 0.1
      }
    );

    for (const { id } of items) {
      const heading = document.getElementById(id);
      if (heading) observer.observe(heading);
    }

    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <>
      <aside className="hidden self-stretch xl:block">
        <nav className="docs-sidebar-scroll sticky top-32 max-h-[calc(100dvh-9rem)] overflow-y-auto pb-8" aria-label={t("on-this-page")}>
          <p className="mb-3 text-[0.7rem] font-medium uppercase tracking-[0.16em] text-muted-foreground/80">{t("on-this-page")}</p>
          <ul className="border-l border-border">
            {items.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className={cn(
                    "-ml-px block border-l py-1 pl-4 text-sm leading-snug transition-colors",
                    item.level === 3 && "pl-7",
                    activeId === item.id ? "border-accent font-medium text-accent" : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="xl:hidden fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-primary-foreground shadow-lg"
        aria-label={t("open-table-of-contents")}
      >
        <RiNodeTree size={18} />
        <span className="text-sm font-medium">{t("toc")}</span>
      </button>

      {mobileOpen && (
        <div className="xl:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-background/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 bg-card border-t border-border rounded-t-xl p-6 max-h-[60vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t("on-this-page")}</p>
              <button type="button" onClick={() => setMobileOpen(false)} className="text-muted-foreground hover:text-foreground">
                <RiCloseLine size={20} />
              </button>
            </div>
            <ul className="space-y-2">
              {items.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "block text-sm transition-colors py-1 border-l-2 pl-3",
                      item.level === 3 && "pl-6",
                      activeId === item.id ? "text-accent border-accent" : "text-muted-foreground border-transparent hover:text-foreground"
                    )}
                  >
                    {item.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
};