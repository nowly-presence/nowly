import { useEffect, useRef, useState } from "react";

export const useStuck = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const element = ref.current;
    const layer = element?.closest<HTMLElement>("[data-tab]");

    if (!element || !layer) return;

    const update = () => {
      const offset = layer.getBoundingClientRect().top + (layer.querySelector("header")?.offsetHeight ?? 0);
      const next = element.getBoundingClientRect().top <= offset + 1;
      setStuck(next);
      layer.toggleAttribute("data-stuck", next);
    };
    update();
    layer.addEventListener("scroll", update, { passive: true });
    return () => {
      layer.removeEventListener("scroll", update);
      layer.removeAttribute("data-stuck");
    };
  }, []);

  return { ref, stuck };
};