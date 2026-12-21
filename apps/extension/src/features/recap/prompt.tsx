import { useEffect } from "react";
import { useNav } from "@/hooks/navigation-provider";
import { useRecap } from "@/hooks/use-recap";

export const RecapPrompt = () => {
  const { stack, push } = useNav();
  const recap = useRecap();
  const due = recap !== null && recap.year !== null && !recap.seen && (recap.summary !== null || !recap.enabled);
  const idle = stack.length === 0;

  useEffect(() => {
    if (due && idle) push({ name: "recap" });
  }, [due]);

  return null;
};