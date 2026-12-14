import { COSMETIC_HOOKS, type CosmeticHook } from "@nowly/shared/cosmetic-packages";
import type { SceneSnapshot } from "@/shared/cosmetic-protocol";

const radiusOf = (element: Element) => parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;

const isShown = (element: Element) => {
  const style = getComputedStyle(element);
  return element.checkVisibility() && style.visibility !== "hidden" && style.opacity !== "0";
};

const CARD_FALLBACK = ["main section.rounded-lg", "main .rounded-lg.border"].map((selector) => `${selector}:not([data-cosmetic="card"] *)`).join(", ");

const selectorOf = (hook: CosmeticHook) => (hook === "card" ? `[data-cosmetic="card"], ${CARD_FALLBACK}` : `[data-cosmetic="${hook}"]`);

const sideClipped = (element: Element) => {
  const { x, y, width, height } = element.getBoundingClientRect();
  let left = x;
  let right = x + width;

  for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (getComputedStyle(parent).overflowX === "visible") continue;

    const bounds = parent.getBoundingClientRect();
    left = Math.max(left, bounds.left);
    right = Math.min(right, bounds.right);
  }

  return {
    x: left,
    y,
    width: right - left,
    height
  };
};

const placesOf = (hook: CosmeticHook) =>
  Array.from(document.querySelectorAll(selectorOf(hook)))
    .filter(isShown)
    .map((element) => ({
      rect: sideClipped(element),
      radius: radiusOf(element)
    }))
    .filter(({ rect, radius }) => rect.width > radius * 2);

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