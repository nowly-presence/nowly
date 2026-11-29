import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { NeonFilter } from "@/components/shared/neon-filter";
import { packageCss } from "@nowly/shared/cosmetic-packages";

export const CosmeticStyles = ({ packages }: {
  packages: CosmeticPackage[];
}) => {
  const sheets = packages.flatMap((pack) => {
    const css = packageCss(pack);
    return css === null
      ? []
      : [
          {
            id: pack.manifest.id,
            css
          }
        ];
  });

  return (
    <>
      {sheets.some(({ css }) => css.includes("#cos-neon")) && <NeonFilter id="cos-neon" />}
      {sheets.map(({ id, css }) => (
        <style key={id} data-cosmetic-package={id}>
          {css}
        </style>
      ))}
    </>
  );
};