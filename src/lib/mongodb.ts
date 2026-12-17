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
};

export const mongoClient =
  globalForMongo.carenestMongoClient ??
  new MongoClient(mongoUri, { appName: "carenest-client" });

if (process.env.NODE_ENV !== "production") {
  globalForMongo.carenestMongoClient = mongoClient;
}

export const mongoDb: Db = mongoClient.db(mongoDbName);
