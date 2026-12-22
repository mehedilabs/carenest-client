import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
// @ts-expect-error Node 22 registerHooks is not declared in current @types/node.
import { registerHooks } from "node:module";

const projectUrl = new URL("../", import.meta.url);
const headersModuleUrl =
  "data:text/javascript,export function headers(){return new Headers()}";
const authModuleUrl =
  "data:text/javascript,export const auth={api:{getSession:async()=>null}}";

registerHooks({
  resolve(
    specifier: string,
    context: object,
    nextResolve: (specifier: string, context: object) => unknown,
  ) {
    if (specifier === "next/server") {
      return nextResolve("next/server.js", context);
    }

    if (specifier === "next/navigation") {
      return nextResolve("next/navigation.js", context);
    }

    if (specifier === "next/headers") {
      return {
        url: headersModuleUrl,
        shortCircuit: true,
      };
    }

    if (specifier === "@/lib/auth") {
      return {
        url: authModuleUrl,
        shortCircuit: true,
      };
    }

    if (specifier.startsWith("@/")) {
      const resolvedUrl = new URL(`src/${specifier.slice(2)}`, projectUrl);
      if (!resolvedUrl.pathname.match(/\.[a-z]+$/i)) {
        resolvedUrl.pathname += ".ts";
      }
      return nextResolve(resolvedUrl.href, context);
    }

    const parentUrl =
      "parentURL" in context && typeof context.parentURL === "string"
        ? context.parentURL
        : "";

    if (
      specifier.startsWith(".") &&
      !specifier.match(/\.[a-z]+$/i) &&
      parentUrl.startsWith(projectUrl.href) &&
      !parentUrl.includes("/node_modules/")
    ) {
      return nextResolve(`${specifier}.ts`, context);
    }

    return nextResolve(specifier, context);
  },
});

Object.assign(process.env, { NODE_ENV: "production" });
process.env.MONGODB_URI = "mongodb://localhost:27017";
process.env.MONGODB_DB_NAME = "carenest-test";
process.env.NEXT_PUBLIC_API_URL = "https://api.example.com";

type SessionApi = {
  getSession: () => Promise<unknown>;
};

let auth: {
  api: {
    getSession: () => Promise<unknown>;
  };
};
let NextRequest: typeof import("next/server").NextRequest;
let mongoClient: typeof import("../src/lib/mongodb").mongoClient;
let mongoDb: typeof import("../src/lib/mongodb").mongoDb;
let getMongoClient: typeof import("../src/lib/mongodb").getMongoClient;
let proxy: typeof import("../src/proxy").proxy;
let getApiBaseUrl: typeof import("../src/lib/api-client").getApiBaseUrl;
let getServerSession: typeof import("../src/lib/server-auth").getServerSession;

before(async () => {
  ({ NextRequest } = await import("next/server"));
  ({ auth } = await import(authModuleUrl));
  ({ mongoClient, mongoDb, getMongoClient } =
    await import("../src/lib/mongodb"));
  ({ proxy } = await import("../src/proxy"));
  ({ getApiBaseUrl } = await import("../src/lib/api-client"));
  ({ getServerSession } = await import("../src/lib/server-auth"));
});

after(async () => {
  await mongoClient.close();
});

describe("Production MongoDB lifecycle", () => {
  it("reuses the production MongoClient through globalThis", () => {
    const globalForMongo = globalThis as typeof globalThis & {
      carenestMongoClient?: typeof mongoClient;
    };

    assert.equal(globalForMongo.carenestMongoClient, mongoClient);
    assert.equal(mongoDb.client, mongoClient);
  });

  it("replaces a cached closed MongoClient", async () => {
    const globalForMongo = globalThis as typeof globalThis & {
      carenestMongoClient?: typeof mongoClient;
    };
    const closedClient = new (await import("mongodb")).MongoClient(
      process.env.MONGODB_URI!,
    );
    await closedClient.close();
    globalForMongo.carenestMongoClient = closedClient;

    const replacement = await getMongoClient();

    assert.notEqual(replacement, closedClient);
    assert.equal(globalForMongo.carenestMongoClient, replacement);
    await replacement.close();
    globalForMongo.carenestMongoClient = mongoClient;
  });

  it("shares one MongoClient during concurrent initialization", async () => {
    const globalForMongo = globalThis as typeof globalThis & {
      carenestMongoClient?: typeof mongoClient;
      carenestMongoInitPromise?: Promise<typeof mongoClient>;
    };
    delete globalForMongo.carenestMongoClient;
    delete globalForMongo.carenestMongoInitPromise;

    const [first, second] = await Promise.all([
      getMongoClient(),
      getMongoClient(),
    ]);

    assert.equal(first, second);
    assert.equal(globalForMongo.carenestMongoClient, first);
    await first.close();
    globalForMongo.carenestMongoClient = mongoClient;
  });
});

describe("Production API URL configuration", () => {
  it("uses the configured production API URL", () => {
    assert.equal(
      getApiBaseUrl("https://api.example.com///", "production"),
      "https://api.example.com",
    );
  });

  it("throws a clear error when production configuration is missing", () => {
    assert.throws(
      () => getApiBaseUrl("", "production"),
      /NEXT_PUBLIC_API_URL is not configured/,
    );
  });

  it("preserves the local development fallback", () => {
    assert.equal(
      getApiBaseUrl("", "development"),
      "http://localhost:5000",
    );
  });
});

describe("Session lookup failure handling", () => {
  it("returns 503 for dashboard session lookup failures", async () => {
    const sessionApi = auth.api as unknown as SessionApi;
    sessionApi.getSession = async () => {
      throw new Error("MongoTopologyClosedError");
    };

    const response = await proxy(
      new NextRequest("https://example.com/dashboard/admin"),
    );

    assert.equal(response.status, 503);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.equal(response.headers.get("Location"), null);
  });

  it("allows guest routes to continue when session lookup fails", async () => {
    const sessionApi = auth.api as unknown as SessionApi;
    sessionApi.getSession = async () => {
      throw new Error("MongoTopologyClosedError");
    };

    const response = await proxy(new NextRequest("https://example.com/login"));

    assert.equal(response.status, 200);
    assert.equal(response.headers.get("x-middleware-next"), "1");
  });

  it("redirects a genuinely unauthenticated dashboard request to login", async () => {
    const sessionApi = auth.api as unknown as SessionApi;
    sessionApi.getSession = async () => null;

    const response = await proxy(
      new NextRequest("https://example.com/dashboard/admin"),
    );

    assert.equal(response.status, 307);
    assert.equal(response.headers.get("Location"), "https://example.com/login");
  });

  it("allows a successful ADMIN session on the admin dashboard", async () => {
    const sessionApi = auth.api as unknown as SessionApi;
    sessionApi.getSession = async () => ({
      user: {
        role: "ADMIN",
        suspended: false,
      },
    });

    const response = await proxy(
      new NextRequest("https://example.com/dashboard/admin"),
    );

    assert.equal(response.status, 200);
    assert.equal(response.headers.get("x-middleware-next"), "1");
  });

  it("redirects a USER session away from the admin dashboard", async () => {
    const sessionApi = auth.api as unknown as SessionApi;
    sessionApi.getSession = async () => ({
      user: {
        role: "USER",
        suspended: false,
      },
    });

    const response = await proxy(
      new NextRequest("https://example.com/dashboard/admin"),
    );

    assert.equal(response.status, 307);
    assert.equal(
      response.headers.get("Location"),
      "https://example.com/dashboard/patient",
    );
  });

  it("returns a successful server session", async () => {
    const sessionApi = auth.api as unknown as SessionApi;
    const session = {
      user: {
        role: "ADMIN",
        suspended: false,
      },
    };
    sessionApi.getSession = async () => session;

    assert.equal(await getServerSession(), session);
  });

  it("propagates server session lookup failures instead of redirecting", async () => {
    const sessionApi = auth.api as unknown as SessionApi;
    sessionApi.getSession = async () => {
      throw new Error("MongoTopologyClosedError");
    };

    await assert.rejects(
      getServerSession(),
      (error: unknown) =>
        error instanceof Error &&
        error.message === "MongoTopologyClosedError",
    );
  });
});
