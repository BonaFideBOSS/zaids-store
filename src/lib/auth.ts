import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins/admin";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/prisma";
import { serverEnv } from "@/lib/env";

/**
 * Parse comma-separated admin user IDs from the environment variable.
 * Empty string yields an empty array.
 */
function parseAdminUserIds(raw: string): string[] {
  if (!raw.trim()) return [];
  return raw
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

export const auth = betterAuth({
  secret: serverEnv.BETTER_AUTH_SECRET,
  baseURL: serverEnv.BETTER_AUTH_URL,
  trustedOrigins: [serverEnv.BETTER_AUTH_URL],

  database: prismaAdapter(prisma, { provider: "postgresql" }),

  emailAndPassword: {
    enabled: true,
  },

  socialProviders: {
    google: {
      clientId: serverEnv.GOOGLE_CLIENT_ID,
      clientSecret: serverEnv.GOOGLE_CLIENT_SECRET,
    },
  },

  plugins: [
    admin({
      adminUserIds: parseAdminUserIds(serverEnv.BETTER_AUTH_ADMIN_USER_IDS),
    }),
    nextCookies(),
  ],
});

export type Auth = typeof auth;
