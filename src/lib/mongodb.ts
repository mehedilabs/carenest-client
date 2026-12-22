import { MongoClient, type Db } from "mongodb";

function getRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`${name} is not defined in environment variables`);
  }

  return value;
}

const mongoUri = getRequiredEnv("MONGODB_URI");
const mongoDbName = getRequiredEnv("MONGODB_DB_NAME");

const globalForMongo = globalThis as typeof globalThis & {
  carenestMongoClient?: MongoClient;
  carenestMongoInitPromise?: Promise<MongoClient>;
};

function createMongoClient(): MongoClient {
  return new MongoClient(mongoUri, { appName: "carenest-client" });
}

function isClosedTopologyError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  return (
    error.name === "MongoTopologyClosedError" ||
    error.name === "MongoClientClosedError" ||
    error.name === "MongoNotConnectedError"
  );
}

async function resolveMongoClient(): Promise<MongoClient> {
  const cachedClient = globalForMongo.carenestMongoClient;
  if (!cachedClient) {
    return createMongoClient();
  }

  try {
    await cachedClient.db(mongoDbName).command({ ping: 1 });
    return cachedClient;
  } catch (error) {
    if (isClosedTopologyError(error)) {
      return createMongoClient();
    }

    return cachedClient;
  }
}

export async function getMongoClient(): Promise<MongoClient> {
  const pendingInitialization =
    globalForMongo.carenestMongoInitPromise ??
    resolveMongoClient();

  globalForMongo.carenestMongoInitPromise = pendingInitialization;

  try {
    const client = await pendingInitialization;
    globalForMongo.carenestMongoClient = client;
    return client;
  } finally {
    if (globalForMongo.carenestMongoInitPromise === pendingInitialization) {
      delete globalForMongo.carenestMongoInitPromise;
    }
  }
}

export const mongoClient = await getMongoClient();
export const mongoDb: Db = mongoClient.db(mongoDbName);
