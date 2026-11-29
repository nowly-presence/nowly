import { COSMETIC_HOOKS, type CosmeticHook } from "@nowly/shared/cosmetic-packages";
import type { SceneSnapshot } from "@/shared/cosmetic-protocol";

const radiusOf = (element: Element) => parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;

const isShown = (element: Element) => {
  const style = getComputedStyle(element);
  return element.checkVisibility() && style.visibility !== "hidden" && style.opacity !== "0";
};

const CARD_FALLBACK = "main section.rounded-lg, main .rounded-lg.border";

const selectorOf = (hook: CosmeticHook) => (hook === "card" ? `[data-cosmetic="card"], ${CARD_FALLBACK}` : `[data-cosmetic="${hook}"]`);

const placesOf = (hook: CosmeticHook) =>
  Array.from(document.querySelectorAll(selectorOf(hook)))
    .filter(isShown)
    .map((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return {
        rect: { x, y, width, height },
        radius: radiusOf(element)
      };
    });

export const readScene = (variables: readonly string[]): Pick<SceneSnapshot, "hooks" | "palette" | "width" | "height"> => {
  const style = getComputedStyle(document.documentElement);

  return {
    width: window.innerWidth,
    height: window.innerHeight,
    hooks: Object.fromEntries(
      COSMETIC_HOOKS.map((hook) => [
        hook,
        placesOf(hook)
      ])
    ),
    palette: Object.fromEntries(
      variables.map((name) => [
        name,
        style.getPropertyValue(name).trim()
      ])
    )
  };
};