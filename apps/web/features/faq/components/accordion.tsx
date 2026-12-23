"use client";

import { cn } from "@nowly/ui/utils";
import { RiArrowDownSLine, RiArrowUpSLine } from "@nowly/ui/icons";
import { useState } from "react";

export type FaqAccordionItem = {
  id: string;
  question: string;
  answer: string;
};

export type FaqAccordionGroup = {
  id: string;
  title: string;
  items: FaqAccordionItem[];
};

const AccordionItem = ({ item, open, onToggle }: { item: FaqAccordionItem; open: boolean; onToggle: () => void }) => (
  <div>
    <button
      type="button"
      id={`faq-trigger-${item.id}`}
      aria-expanded={open}
      aria-controls={`faq-panel-${item.id}`}
      onClick={onToggle}
      className="flex w-full cursor-pointer items-start justify-between gap-4 px-5 py-5 text-left text-base font-medium text-foreground outline-offset-2 transition-colors hover:text-foreground sm:px-7 sm:text-lg"
    >
      <span>{item.question}</span>
      <span aria-hidden className="mt-0.5 shrink-0 text-accent">
        {open ? <RiArrowUpSLine className="size-5" /> : <RiArrowDownSLine className="size-5" />}
      </span>
    </button>
    <div
      id={`faq-panel-${item.id}`}
      role="region"
      aria-labelledby={`faq-trigger-${item.id}`}
      aria-hidden={!open}
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none",
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      )}
    >
      <div className="overflow-hidden">
        <p className="max-w-3xl px-5 pb-5 text-base leading-relaxed text-muted-foreground sm:px-7 sm:pb-6">{item.answer}</p>
      </div>
    </div>
  </div>
);

export const FaqAccordion = ({ items, defaultOpenId = null, className }: {
  items: FaqAccordionItem[];
  defaultOpenId?: string | null;
  className?: string;
}) => {
  const [openId, setOpenId] = useState<string | null>(defaultOpenId);

  return (
    <div className={cn("divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card", className)}>
      {items.map((item) => (
        <AccordionItem key={item.id} item={item} open={openId === item.id} onToggle={() => setOpenId((current) => (current === item.id ? null : item.id))} />
      ))}
    </div>
  );
};

export const FaqGroupedAccordion = ({ groups }: {
  groups: FaqAccordionGroup[];
}) => {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="max-w-4xl space-y-14">
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`faq-${group.id}`}>
          <h2 id={`faq-${group.id}`} className="mb-5 text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
            {group.title}
          </h2>
          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {group.items.map((item) => (
              <AccordionItem
                key={item.id}
                item={item}
                open={openId === item.id}
                onToggle={() => setOpenId((current) => (current === item.id ? null : item.id))}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};