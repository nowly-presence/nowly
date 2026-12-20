import { selectorFor } from "@/shared/creator/creator-selector";

export const OUTLINE_NODES_DEFAULT = 200;
export const OUTLINE_NODES_MAX = 400;
const OUTLINE_TEXT_MAX = 80;
const OUTLINE_CANDIDATES = "h1,h2,h3,h4,h5,h6,a,button,img,time,p,span,div,li,[itemprop],[data-testid]";
const OUTLINE_SKIPPED = "script,style,noscript,input,textarea,select,option,form[autocomplete=off]";
const META_PROPERTIES = ["og:title", "og:description", "og:image", "og:type", "og:site_name"] as const;

export type PageOutline = {
  url: string;
  title: string;
  meta: Record<string, string>;
  elements: {
    selector: string;
    tag: string;
    text?: string;
    image?: string;
    link?: string;
  }[];
};

const ownText = (element: Element): string =>
  [...element.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent ?? "")
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, OUTLINE_TEXT_MAX);

const withoutQuery = (value: string): string => value.replace(/[?#].*$/, "");

export const buildPageOutline = (root: Document, url: string, maxNodes: number): PageOutline => {
  const meta = Object.fromEntries(
    META_PROPERTIES.flatMap((property) => {
      const content = root.querySelector(`meta[property="${property}"]`)?.getAttribute("content");
      return content
        ? [
            [
              property,
              content.slice(0, OUTLINE_TEXT_MAX * 2)
            ]
          ]
        : [];
    })
  );
  const elements: PageOutline["elements"] = [];

  for (const element of root.body?.querySelectorAll(OUTLINE_CANDIDATES) ?? []) {
    if (elements.length >= maxNodes) break;

    if (element.closest(OUTLINE_SKIPPED)) continue;

    const tag = element.tagName.toLowerCase();
    const text = ownText(element);
    const image = element instanceof HTMLImageElement ? withoutQuery(element.currentSrc || element.src) : undefined;
    const link = element instanceof HTMLAnchorElement && text ? withoutQuery(element.href) : undefined;

    if (!text && !image) continue;

    elements.push({
      selector: selectorFor(element),
      tag,
      ...(text ? { text } : {}),
      ...(image ? { image } : {}),
      ...(link ? { link } : {})
    });
  }

  return {
    url: withoutQuery(url),
    title: root.title.slice(0, OUTLINE_TEXT_MAX * 2),
    meta,
    elements
  };
};