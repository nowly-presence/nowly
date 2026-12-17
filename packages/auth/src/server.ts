import { account, session, user, verification } from "@nowly/database/schema/auth";
import type { Database } from "@nowly/database/client";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

const DEV_WEB_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:3003", "http://127.0.0.1:3003"];
const COOKIE_DOMAIN = ".nowly.me";
export const AUTH_BASE_PATH = "/auth";

export type AuthOptions = {
  secret: string;
  baseURL: string;
  frontendUrl: string;
  accountUrl: string;
  production: boolean;
  discord: {
    clientId: string;
    clientSecret: string;
  };
  onDiscordAccount?: (discordId: string, accessToken: string) => Promise<void>;
};

const DISCORD_JOIN_SCOPE = "guilds.join";

export const authTrustedOrigins = (frontendUrl: string, accountUrl: string, production: boolean): string[] => [
  ...new Set([frontendUrl, accountUrl, ...(production ? [] : DEV_WEB_ORIGINS)])
];

const notifyDiscordAccount = async (account: {
  providerId?: string;
  accountId?: string;
  accessToken?: string | null;
}, onDiscordAccount: AuthOptions["onDiscordAccount"]): Promise<void> => {
  if (!onDiscordAccount || account.providerId !== "discord" || !account.accountId || !account.accessToken) return;

  await onDiscordAccount(account.accountId, account.accessToken).catch(() => undefined);
};

export const createAuth = (db: Database, options: AuthOptions) =>
  betterAuth({
    secret: options.secret,
    baseURL: options.baseURL,
    basePath: AUTH_BASE_PATH,
    trustedOrigins: authTrustedOrigins(options.frontendUrl, options.accountUrl, options.production),
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user, session, account, verification }
    }),
    advanced: {
      crossSubDomainCookies: {
        enabled: true,
        domain: COOKIE_DOMAIN
      }
    },
    socialProviders: {
      discord: {
        clientId: options.discord.clientId,
        clientSecret: options.discord.clientSecret,
        scope: options.onDiscordAccount ? [DISCORD_JOIN_SCOPE] : [],
        overrideUserInfoOnSignIn: true,
        mapProfileToUser: (profile) => ({
          discordId: profile.id,
          discordUsername: profile.username,
          discordBanner: profile.banner ?? null
        })
      }
    },
    databaseHooks: {
      account: {
        create: {
          after: (account) => notifyDiscordAccount(account, options.onDiscordAccount)
        },
        update: {
          after: (account) => notifyDiscordAccount(account, options.onDiscordAccount)
        }
      }
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          input: false,
          defaultValue: "user"
        },
        discordId: {
          type: "string",
          required: false,
          input: false
        },
        discordUsername: {
          type: "string",
          required: false,
          input: false
        },
        discordBanner: {
          type: "string",
          required: false,
          input: false
        },
        verified: {
          type: "boolean",
          input: false,
          defaultValue: false
        }
      }
    }
  });

export type Auth = ReturnType<typeof createAuth>;