import { brandLockup } from "@/shared/brand";
import { assetUrl } from "@/shared/presence-assets";

const WIDTH = 1080;
const HEIGHT = 1350;
const EDGE = 84;
const LOCKUP_HEIGHT = 96;
const LOCKUP_SHIFT = 9;
const CARD_TOP = 612;
const CARD_HEIGHT = 168;
const CARD_GAP = 22;
const TILE = 128;
const TILE_INSET = 20;
const ICON = 80;
const BAR_HEIGHT = 14;
const FONT = "Satoshi, system-ui, sans-serif";
const INK = "#e4f2ff";
const MUTED = "#808e9b";

export type RecapImageContent = {
  title: string;
  hours: string;
  hoursLabel: string;
  footer: string;
  services: {
    slug: string;
    name: string;
    time: string;
    share: number;
    color: string;
  }[];
};

const loadImage = async (url: string): Promise<HTMLImageElement | null> => {
  try {
    const response = await fetch(url);

    if (!response.ok) return null;

    const source = URL.createObjectURL(await response.blob());
    const image = new Image();
    image.src = source;
    await image.decode();
    URL.revokeObjectURL(source);
    return image;
  } catch {
    return null;
  }
};

const fill = (context: CanvasRenderingContext2D, color: string, x: number, y: number, width: number, height: number, radius: number): void => {
  context.fillStyle = color;
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fill();
};

const write =
  (context: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, weight: number, color: string, align: CanvasTextAlign = "left"): number => {
    context.font = `${weight} ${size}px ${FONT}`;
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(text, x, y);
    return context.measureText(text).width;
  };

const contain = (context: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, box: number): void => {
  const ratio = image.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : 1;
  const width = ratio >= 1 ? box : box * ratio;
  const height = ratio >= 1 ? box / ratio : box;
  context.drawImage(image, x + (box - width) / 2, y + (box - height) / 2, width, height);
};

export const renderRecapImage = async (content: RecapImageContent): Promise<Blob | null> => {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");

  if (!context) return null;

  await Promise.all([400, 700, 800].map((weight) => document.fonts.load(`${weight} 40px Satoshi`)));
  const [lockup, ...icons] = await Promise.all([
    loadImage(brandLockup("white")),
    ...content.services.map((service) => loadImage(assetUrl(service.slug, "icon")))
  ]);

  const background = context.createLinearGradient(0, 0, WIDTH * 0.5, HEIGHT);
  background.addColorStop(0, "#0f2b36");
  background.addColorStop(0.62, "#07080c");
  context.fillStyle = background;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  if (lockup?.naturalHeight) {
    context.drawImage(lockup, EDGE - LOCKUP_SHIFT, EDGE, LOCKUP_HEIGHT * (lockup.naturalWidth / lockup.naturalHeight), LOCKUP_HEIGHT);
  } else write(context, "Nowly", EDGE, EDGE + 64, 56, 700, INK);

  write(context, content.title, EDGE, 308, 46, 400, MUTED);
  context.letterSpacing = "-7px";
  const hoursWidth = write(context, content.hours, EDGE, 536, 250, 800, INK);
  context.letterSpacing = "0px";
  write(context, content.hoursLabel, EDGE + hoursWidth + 56, 536, 80, 600, MUTED);

  content.services.forEach((service, index) => {
    const top = CARD_TOP + index * (CARD_HEIGHT + CARD_GAP);
    const textLeft = EDGE + TILE_INSET + TILE + 30;
    const textRight = WIDTH - EDGE - 34;
    const barWidth = textRight - textLeft;
    const icon = icons[index];

    fill(context, "rgb(228 242 255 / 0.06)", EDGE, top, WIDTH - EDGE * 2, CARD_HEIGHT, 46);
    fill(context, "rgb(228 242 255 / 0.09)", EDGE + TILE_INSET, top + TILE_INSET, TILE, TILE, 30);
    if (icon) contain(context, icon, EDGE + TILE_INSET + (TILE - ICON) / 2, top + TILE_INSET + (TILE - ICON) / 2, ICON);
    write(context, service.name, textLeft, top + 86, 40, 400, INK);
    write(context, service.time, textRight, top + 86, 40, 700, INK, "right");
    fill(context, "rgb(228 242 255 / 0.08)", textLeft, top + 110, barWidth, BAR_HEIGHT, BAR_HEIGHT / 2);
    fill(context, service.color, textLeft, top + 110, barWidth * service.share, BAR_HEIGHT, BAR_HEIGHT / 2);
  });

  write(context, content.footer, EDGE, HEIGHT - EDGE, 32, 400, MUTED);
  write(context, "nowly.me", WIDTH - EDGE, HEIGHT - EDGE, 32, 400, MUTED, "right");

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
};