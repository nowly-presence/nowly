import { cn } from "@nowly/ui/utils";
import Image from "next/image";

const SIZES = "(min-width: 1280px) 520px, (min-width: 1024px) 44vw, (min-width: 640px) 460px, calc(100vw - 40px)";

type ThemedShotProps = {
  /** CDN path without extension. `<src>.png` holds the light UI shown on the dark theme, `<src>-dark.png` the reverse. */
  src: string;
  className?: string;
};

export const ThemedShot = ({ src, className }: ThemedShotProps) => (
  <div className={cn("relative mx-auto w-full max-w-[460px] self-end lg:mt-20 lg:aspect-auto lg:h-[380px] lg:max-w-none", className)}>
    <Image src={`${src}.png`} alt="" fill sizes={SIZES} className="hidden object-cover object-top dark:block" />
    <Image src={`${src}-dark.png`} alt="" fill sizes={SIZES} className="object-cover object-top dark:hidden" />
  </div>
);