import "server-only";

import { S3Client } from "@aws-sdk/client-s3";

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
}

type StorageConfig = {
  client: S3Client;
  bucket: string;
};

let storage: StorageConfig | undefined;

export function getStorage(): StorageConfig {
  if (storage) return storage;

  const endpoint = new URL(requireEnv("R2_ENDPOINT"));

  if (
    endpoint.protocol !== "https:" ||
    !endpoint.hostname.endsWith(".r2.cloudflarestorage.com") ||
    endpoint.pathname !== "/" ||
    endpoint.search ||
    endpoint.hash ||
    endpoint.username ||
    endpoint.password
  ) {
    throw new Error(
      "R2_ENDPOINT must be your HTTPS S3 endpoint without a bucket name or query parameters.",
    );
  }

  storage = {
    bucket: requireEnv("R2_BUCKET_NAME"),
    client: new S3Client({
      region: "auto",
      endpoint: endpoint.origin,
      credentials: {
        accessKeyId: requireEnv("R2_ACCESS_KEY_ID"),
        secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY"),
      },
    }),
  };

  return storage;
}