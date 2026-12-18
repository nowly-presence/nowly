import { RiDiscordFill, RiGithubFill } from "@remixicon/react";
import { useNav } from "@/hooks/navigation-provider";
import { personAuthor } from "@/lib/library-author";
import { cn } from "@/ui/cn";

type Author = {
  name: string;
  github?: string;
  discord?: string;
};

type AuthorLinkVariant = "inline" | "row";

const VARIANT_CLASSES: Record<
  AuthorLinkVariant,
  {
    link: string;
    icon: string;
  }
> = {
  inline: {
    link: "inline-flex items-center gap-1 font-medium underline decoration-line-strong underline-offset-4 hover:decoration-primary",
    icon: "size-3.5"
  },
  row: {
    link: "flex items-center gap-1.5 text-label-md",
    icon: ""
  }
};

export const AuthorLink = ({ author, variant = "inline" }: {
  author: Author;
  variant?: AuthorLinkVariant;
}) => {
  const { openLibraryByAuthor } = useNav();
  const target = personAuthor(author);

  if (!target) return (
    <span className={cn("text-ink", variant === "row" && "text-label-md")}>
      {author.name}
    </span>
  );

  const classes = VARIANT_CLASSES[variant];
  const Icon = author.github ? RiGithubFill : RiDiscordFill;
  return (
    <button type="button" onClick={() => openLibraryByAuthor(target)} className={cn("text-ink transition-colors hover:text-primary", classes.link)}>
      <Icon className={classes.icon} />
      {author.name}
    </button>
  );
};