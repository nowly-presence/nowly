export type NoloCostume = "winter";

export type NoloCostumeLayer = {
  d: string;
  fill: string;
};

export type NoloCostumeArt = {
  transform: string;
  overhang: number;
  layers: readonly NoloCostumeLayer[];
};

export const NOLO_COSTUMES: Record<NoloCostume, NoloCostumeArt> = {
  winter: {
    transform: "rotate(-3 256 64)",
    overhang: 0.3,
    layers: [
      {
        d: "M80 52C80 -40 160 -84 256 -84C352 -84 432 -40 432 52Z",
        fill: "var(--nolo-hat)"
      },
      {
        d: "M62 40C150 22 362 22 450 40L456 84C362 66 150 66 56 84Z",
        fill: "var(--nolo-hat-band)"
      },
      {
        d: "M216 -108A40 40 0 1 0 296 -108A40 40 0 1 0 216 -108Z",
        fill: "var(--nolo-hat-tip)"
      }
    ]
  }
};