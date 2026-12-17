import { getDb } from "@/db/client";
import { joinCommunity } from "@/features/discord-community/discord-community.service";
import { authTrustedOrigins as trustedOrigins, createAuth } from "@nowly/auth/server";
import { serverEnv } from "@nowly/env/server";

const isProduction = (): boolean => process.env.NODE_ENV === "production";

export const authTrustedOrigins = (): string[] => trustedOrigins(serverEnv.FRONTEND_URL, serverEnv.ACCOUNT_URL, isProduction());

let instance: ReturnType<typeof createAuth> | undefined;

export const getAuth = () => {
  instance ??= createAuth(getDb(), {
    secret: serverEnv.BETTER_AUTH_SECRET,
    baseURL: serverEnv.BETTER_AUTH_URL,
    frontendUrl: serverEnv.FRONTEND_URL,
    accountUrl: serverEnv.ACCOUNT_URL,
    production: isProduction(),
    discord: {
      clientId: serverEnv.DISCORD_CLIENT_ID,
      clientSecret: serverEnv.DISCORD_CLIENT_SECRET
    },
    onDiscordAccount: serverEnv.DISCORD_BOT_TOKEN ? joinCommunity : undefined
  });
  return instance;
};