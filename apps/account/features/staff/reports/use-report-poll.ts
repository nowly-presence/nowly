"use client";

import { REPORT_POLL_MS } from "@/features/staff/reports/api";
import { useCallback, useEffect, useState } from "react";

export const useReportPoll = <T>(load: () => Promise<T>) => {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    try {
      setData(await load());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [load]);

  useEffect(() => {
    void reload();
    const timer = window.setInterval(() => void reload(), REPORT_POLL_MS);

    return () => window.clearInterval(timer);
  }, [reload]);

  return { data, failed, reload };
};