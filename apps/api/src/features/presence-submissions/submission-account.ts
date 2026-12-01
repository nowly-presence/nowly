import { linkedDiscordId } from "@/features/account/discord-link.service";

export const accountDiscordId = async (userId: string, stored: string | null): Promise<string | null> => stored ?? (await linkedDiscordId(userId));