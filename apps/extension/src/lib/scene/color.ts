const SHORT_HEX = /^#([0-9a-f]{3,4})$/i;

export const expandHex = (color: string): string => {
  const digits = SHORT_HEX.exec(color)?.[1];
  return digits ? `#${Array.from(digits, (digit) => digit + digit).join("")}` : color;
};