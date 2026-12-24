import { cn } from "@nowly/ui/utils";
import Image from "next/image";

const SIZES = "(min-width: 1024px) 512px, calc(100vw - 40px)";

type ThemedShotProps = {
  /** CDN path without extension. `<src>.png` holds the light UI shown on the dark theme, `<src>-dark.png` the reverse. */
  src: string;
  className?: string;
};

export const ThemedShot = ({ src, className }: ThemedShotProps) => (
  <div className={cn("relative w-full", className)}>
    <Image src={`${src}.png`} alt="" fill sizes={SIZES} className="hidden object-cover object-top dark:block" />
    <Image src={`${src}-dark.png`} alt="" fill sizes={SIZES} className="object-cover object-top dark:hidden" />
  </div>
);