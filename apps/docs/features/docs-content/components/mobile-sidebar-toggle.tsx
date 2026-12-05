"use client";

import { Button } from "@nowly/ui";
import { RiMenu2Line } from "@nowly/ui/icons";
import { useTranslations } from "next-intl";
import { useSidebar } from "@/components/sidebar-context";

export const MobileSidebarToggle = () => {
  const t = useTranslations("docs");
  const { toggle } = useSidebar();

  return (
    <div className="mb-6 lg:hidden">
      <Button type="button" variant="secondary" size="sm" onClick={toggle}>
        <RiMenu2Line />
        {t("menu")}
      </Button>
    </div>
  );
};