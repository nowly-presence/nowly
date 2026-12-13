const SHORT_SUFFIX_LENGTH = 3;

export type CreatorSeed = {
  host: string;
  name: string;
  iconUrls: string[];
  color?: string;
};

export type SiteInfo = {
  name?: string;
  color?: string;
  iconUrls: string[];
};

export const nameFromHost = (host: string): string => {
  const labels = host.split(".");
  const suffixed = labels.length > 2 && labels[labels.length - 2].length <= SHORT_SUFFIX_LENGTH;
  const label = labels[labels.length - (suffixed ? 3 : 2)] ?? host;

  return label.charAt(0).toUpperCase() + label.slice(1);
};

const metaContent = (root: Document, selector: string): string | undefined => root.querySelector<HTMLMetaElement>(selector)?.content.trim() || undefined;

const iconSize = (link: HTMLLinkElement): number => Number.parseInt(link.getAttribute("sizes") ?? "", 10) || (link.rel.includes("apple-touch-icon") ? 180 : 0);

export const readSiteInfo = (root: Document): SiteInfo => {
  const color = metaContent(root, 'meta[name="theme-color"]');

  return {
    name: metaContent(root, 'meta[property="og:site_name"]') ?? metaContent(root, 'meta[name="application-name"]'),
    color: color && /^#[0-9a-f]{6}$/i.test(color) ? color : undefined,
    iconUrls: [...root.querySelectorAll<HTMLLinkElement>('link[rel~="icon"], link[rel="apple-touch-icon"]')]
      .sort((left, right) => iconSize(right) - iconSize(left))
      .map((link) => link.href)
      .filter(Boolean)
  };
};