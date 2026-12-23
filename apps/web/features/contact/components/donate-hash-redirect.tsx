"use client";

import { useRouter } from "@/i18n/navigation";
import { useEffect } from "react";

export const DonateHashRedirect = () => {
  const router = useRouter();

  useEffect(() => {
    if (window.location.hash === "#donate") router.replace("/donate");
  }, [router]);

  return null;
};