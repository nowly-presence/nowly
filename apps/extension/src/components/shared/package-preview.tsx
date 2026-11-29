import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { cn } from "@/ui/cn";

export const PackagePreview = ({ pack, className }: {
  pack: CosmeticPackage | undefined;
  className?: string;
}) => {
  const image = pack?.files["preview.png"];

  return image ? (
    <img alt="" src={image} draggable={false} className={cn("object-cover object-top", className)} />
  ) : (
    <span aria-hidden className={cn("block bg-neutral", className)} />
  );
};