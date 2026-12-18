export type LibraryAuthor = {
  key: string;
  name: string;
};

type Person = {
  name: string;
  github?: string;
  discord?: string;
};

export const personAuthor = (person: Person): LibraryAuthor | null => {
  if (person.github) return {
    key: person.github.trim().replace(/^@/, "").toLowerCase(),
    name: person.name
  };

  if (person.discord) return {
    key: `discord.${person.discord}`,
    name: person.name
  };

  return null;
};