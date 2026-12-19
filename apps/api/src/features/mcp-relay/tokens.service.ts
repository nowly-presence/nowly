import { getDb } from "@/db/client";
import { createExtensionToken } from "@/features/account/extension-token.service";
import { extensionToken } from "@nowly/database/schema/account";
import { and, arrayContains, eq, isNull } from "drizzle-orm";

export const revokeMcpTokens = async (userId: string, now = new Date()): Promise<void> => {
  await getDb()
    .update(extensionToken)
    .set({ revokedAt: now })
    .where(and(eq(extensionToken.userId, userId), arrayContains(extensionToken.scopes, ["mcp"]), isNull(extensionToken.revokedAt)));
};

export const issueMcpToken = async (userId: string): Promise<{
  token: string;
  expiresAt: Date;
}> => {
  await revokeMcpTokens(userId);
  return createExtensionToken({
    userId,
    scopes: ["mcp"]
  });
};