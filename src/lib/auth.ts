import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_POLICY_MESSAGE,
  meetsPasswordPolicy,
} from "@/lib/auth-rules";
import { mongoClient, mongoDb } from "@/lib/mongodb";

function getRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`${name} is not defined in environment variables`);
  }

  return value;
}

const betterAuthUrl = getRequiredEnv("BETTER_AUTH_URL").replace(/\/+$/, "");
const betterAuthSecret = getRequiredEnv("BETTER_AUTH_SECRET");
const googleClientId = getRequiredEnv("GOOGLE_CLIENT_ID");
const googleClientSecret = getRequiredEnv("GOOGLE_CLIENT_SECRET");
const useSecureCookies = new URL(betterAuthUrl).protocol === "https:";

const passwordFieldsByEndpoint: Record<string, string> = {
  "/sign-up/email": "password",
  "/reset-password": "newPassword",
  "/change-password": "newPassword",
};

export const auth = betterAuth({
  appName: "CareNest",
  baseURL: betterAuthUrl,
  secret: betterAuthSecret,
  trustedOrigins: [betterAuthUrl],
  database: mongodbAdapter(mongoDb, {
    client: mongoClient,
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
  },
  socialProviders: {
    google: {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: false,
    },
  },
  advanced: {
    useSecureCookies,
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: "lax",
      secure: useSecureCookies,
      path: "/",
    },
  },
  user: {
    additionalFields: {
      phone: {
        type: "string",
        required: false,
        input: false,
        returned: true,
      },
      role: {
        type: ["USER", "OPERATOR", "ADMIN"],
        required: true,
        defaultValue: "USER",
        input: false,
        returned: true,
      },
      operatorVerified: {
        type: "boolean",
        required: true,
        defaultValue: false,
        input: false,
        returned: true,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: {
            ...user,
            role: "USER",
            operatorVerified: false,
          },
        }),
      },
      update: {
        before: async (user) => {
          if ("role" in user || "operatorVerified" in user) {
            throw new APIError("FORBIDDEN", {
              message:
                "Role and operator verification cannot be changed through user profile updates.",
            });
          }
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const passwordField = passwordFieldsByEndpoint[ctx.path];

      if (!passwordField) {
        return;
      }

      const password = (ctx.body as Record<string, unknown> | undefined)?.[
        passwordField
      ];

      if (typeof password === "string" && !meetsPasswordPolicy(password)) {
        throw new APIError("BAD_REQUEST", {
          message: PASSWORD_POLICY_MESSAGE,
        });
      }
    }),
  },
  plugins: [
    jwt({
      jwt: {
        issuer: betterAuthUrl,
        audience: betterAuthUrl,
        expirationTime: "15m",
        definePayload: ({ user }) => ({
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          operatorVerified: user.operatorVerified,
        }),
      },
    }),
    nextCookies(),
  ],
});

export type Auth = typeof auth;
