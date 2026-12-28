import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { RiCloseLine } from "@remixicon/react";
import { NewYearConfetti } from "@/features/new-year/new-year-confetti";
import { NewYearMessage } from "@/features/new-year/new-year-message";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { openUrl, siteUrl } from "@/shared/browser-links";
import { DISCORD_INVITE_URL } from "@/shared/constants";
import { isNewYearWindow, loadNewYearSeen, markNewYearSeen, newYearStart, NEW_YEAR_REPLAY_EVENT, NEW_YEAR_YEAR } from "@/shared/new-year";

const FOCUSABLE = 'a[href], button:not(:disabled), [tabindex="0"]';
const PARAGRAPH_SEPARATOR = "\n\n";

export const NewYearOverlay = () => {
  const { state } = useExtensionState();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [messageComplete, setMessageComplete] = useState(false);
  const completeRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const show = useCallback(() => {
    completeRef.current = false;
    setMessageComplete(false);
    setOpen(true);
    void markNewYearSeen();
  }, []);

  const close = useCallback(() => {
    if (completeRef.current) setOpen(false);
  }, []);

  useEffect(() => {
    if (!state.ready) return;

    let cancelled = false;
    let timer = 0;
    const check = () => {
      if (!isNewYearWindow(new Date())) return;

      void loadNewYearSeen().then((seen) => {
        if (!cancelled && !seen) show();
      });
    };

    void check();
    const remaining = newYearStart(NEW_YEAR_YEAR).getTime() - Date.now();

    if (remaining > 0) {
      const schedule = () => {
        const delay = newYearStart(NEW_YEAR_YEAR).getTime() - Date.now();

        if (delay <= 0) {
          check();
          return;
        }

        timer = window.setTimeout(schedule, Math.min(delay + 100, 2_147_000_000));
      };
      schedule();
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [state.ready, show]);

  useEffect(() => {
    window.addEventListener(NEW_YEAR_REPLAY_EVENT, show);
    return () => window.removeEventListener(NEW_YEAR_REPLAY_EVENT, show);
  }, [show]);

  useEffect(() => {
    if (!open) return;

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }

      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (!first || !last) return;

      if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current || document.activeElement === dialogRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [open, close]);

  if (!open) return null;

  const follow = (url: string) => {
    openUrl(url);
    close();
  };

  const message = [
    t("newYear.thanks"),
    t("newYear.progress"),
    t("newYear.wish")
  ].join(PARAGRAPH_SEPARATOR);

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-year-title"
      className="fixed inset-0 z-[70] overflow-y-auto bg-tertiary text-on-tertiary"
    >
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        style={{ backgroundImage: "radial-gradient(circle at 50% 12%, var(--primary-soft), transparent 52%)" }}
      />
      <NewYearConfetti className="pointer-events-none fixed inset-0 z-[1] size-full" />
      {messageComplete && (
        <button
          type="button"
          aria-label={t("action.close")}
          onClick={close}
          className="fixed top-3 right-3 z-30 flex size-9 items-center justify-center rounded-full text-on-tertiary-muted transition-colors hover:bg-tertiary-line hover:text-on-tertiary"
        >
          <RiCloseLine className="size-5" />
        </button>
      )}
      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-lg flex-col justify-end px-6 pb-10">
        <div ref={panelRef} tabIndex={-1} className="w-full outline-none">
          <NewYearMessage
            message={message}
            onStreamed={() => {
              completeRef.current = true;
              setMessageComplete(true);
            }}
            onDiscord={() => follow(DISCORD_INVITE_URL)}
            onDonate={() => follow(siteUrl("/donate"))}
          />
        </div>
      </div>
    </div>,
    document.body
  );
};