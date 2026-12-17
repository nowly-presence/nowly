type Person = {
  name: string;
  discord?: string;
  github?: string;
};

const isPerson = (value: unknown): value is Person => typeof value === "object" && value !== null && typeof (value as Person).name === "string";

const sameAs = (left: Person, right: Person): boolean =>
  left.discord && right.discord ? left.discord === right.discord : left.name.toLowerCase() === right.name.toLowerCase();

export const withContributors = (metadata: string, existing: unknown[], proposer: Person | null): string => {
  const current = existing.filter(isPerson);

  const contributors = proposer && !current.some((person) => sameAs(person, proposer)) ? [...current, proposer] : current;

  if (contributors.length === 0) return metadata;

  const entries = Object.entries(JSON.parse(metadata) as Record<string, unknown>).flatMap(([key, value]) =>
    key === "author"
      ? [
          [key, value],
          ["contributors", contributors]
        ]
      : [[key, value]]
  );
  return `${JSON.stringify(Object.fromEntries(entries), null, 2)}\n`;
};