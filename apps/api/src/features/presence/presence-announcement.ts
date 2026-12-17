import { serverEnv } from "@nowly/env/server";
import { CDN_BASE_URL, fetchCdn } from "@/shared/cdn";
import { renderCard, type CardKind } from "./announcement/card";

const CHANGELOG_MAX = 1000;
const IMAGE_NAME = "card.png";

export type PresenceAnnouncement = {
  slug: string;
  name: string;
  version: string;
  kind: CardKind;
  changelog: string;
  color?: string;
};

export const buildPresenceAnnouncement = (input: PresenceAnnouncement, withImage: boolean) => {
  const pageUrl = `${serverEnv.FRONTEND_URL.replace(/\/$/, "")}/library/${encodeURIComponent(input.slug)}`;
  const changelog = input.changelog.trim().slice(0, CHANGELOG_MAX);

  return {
    content: [`-# Presence ${input.kind}`, `## ${input.name}`, changelog, `[See what changed](${pageUrl})`].filter(Boolean).join("\n"),
    // Names and changelogs are user-controlled: never let them ping anyone.
    allowed_mentions: { parse: [] as string[] },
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

    const form = new FormData();

    form.set("payload_json", JSON.stringify(buildPresenceAnnouncement(input, image !== null)));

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