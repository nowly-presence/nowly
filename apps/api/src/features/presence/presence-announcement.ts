import { serverEnv } from "@nowly/env/server";
import { CDN_BASE_URL, fetchCdn } from "@/shared/cdn";
import { isCommunityMember } from "@/features/discord-community/discord-community.service";
import { renderCard, type CardKind } from "./announcement/card";

const CHANGELOG_MAX = 1000;
const IMAGE_NAME = "card.png";
const UPDATES_ROLE_ID = "1584170736711639102";

export type PresenceAnnouncement = {
  slug: string;
  name: string;
  version: string;
  kind: CardKind;
  changelog: string;
  color?: string;
  author?: {
    name?: string;
    inServer?: boolean;
    discord?: string;
    github?: string;
  };
};

const NAME_MAX = 40;
const DISCORD_ID = /^\d{17,20}$/;
const GITHUB_LOGIN = /^[a-z\d](?:[a-z\d-]{0,38})$/i;

// Mention a Discord member; a known ID outside the server gets the plain name; no ID gets the name linked to the GitHub profile in <> (no embed).
export const authorLine = (author: PresenceAnnouncement["author"]): string => {
  const name = author?.name?.trim().slice(0, NAME_MAX);
  const discord = author?.discord?.trim();
  const github = author?.github?.trim().replace(/^@/, "");
  const plain = name ? `-# By ${name}` : "";

  if (discord && DISCORD_ID.test(discord)) return author?.inServer ? `-# By <@${discord}>` : plain;
  if (github && GITHUB_LOGIN.test(github)) return `-# By [${(name || github).replace(/[[\]\\]/g, "")}](<https://github.com/${github}>)`;

  return plain;
};

export const buildPresenceAnnouncement = (input: PresenceAnnouncement, withImage: boolean) => {
  const pageUrl = `${serverEnv.FRONTEND_URL.replace(/\/$/, "")}/library/${encodeURIComponent(input.slug)}`;
  const changelog = input.changelog.trim().slice(0, CHANGELOG_MAX);

  return {
    content: [
      `-# Presence ${input.kind} // <@&${UPDATES_ROLE_ID}>`,
      `## ${input.name}`,
      authorLine(input.author),
      changelog,
      `[See what changed](<${pageUrl}>)`
    ]
      .filter(Boolean)
      .join("\n"),
    // Names and changelogs are user-controlled: only the updates role may ping.
    allowed_mentions: {
      parse: [] as string[],
      roles: [UPDATES_ROLE_ID]
    },
    ...(withImage
      ? {
          attachments: [
            {
              id: 0,
              filename: IMAGE_NAME
            }
          ]
        }
      : {})
  };
};

const renderImage = async (input: PresenceAnnouncement): Promise<Buffer | null> => {
  try {
    const response = await fetchCdn(`${CDN_BASE_URL}/presences/${encodeURIComponent(input.slug)}/assets/logo.png`);

    if (!response) return null;

    return await renderCard({
      kind: input.kind,
      name: input.name,
      logo: Buffer.from(await response.arrayBuffer()),
      accent: input.color
    });
  } catch (error) {
    console.warn(`Presence announcement image failed for ${input.slug}`, error);

    return null;
  }
};

// Never throws: a Discord outage must not fail the release sync.
export const announcePresence = async (input: PresenceAnnouncement): Promise<void> => {
  const webhookUrl = serverEnv.DISCORD_WEBHOOK_PRESENCE_URL;

  if (!webhookUrl) return;

  try {
    const image = await renderImage(input);

    const discord = input.author?.discord?.trim();
    const inServer = discord && DISCORD_ID.test(discord) ? (await isCommunityMember(discord)) === true : false;
    const message = {
      ...input,
      author: { ...input.author, inServer }
    };

    const form = new FormData();

    form.set("payload_json", JSON.stringify(buildPresenceAnnouncement(message, image !== null)));

    if (image) form.set("files[0]", new Blob([new Uint8Array(image)], { type: "image/png" }), IMAGE_NAME);

    const response = await fetch(webhookUrl, {
      method: "POST",
      body: form
    });

    if (!response.ok) console.warn(`Presence announcement rejected (${response.status}) for ${input.slug}`);
  } catch (error) {
    console.warn(`Presence announcement failed for ${input.slug}`, error);
  }
};