import { randomUUID } from "node:crypto";
import { config } from "dotenv";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

config({ path: ".env.local", quiet: true });

async function main() {
  const required = [
    "R2_ENDPOINT",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET_NAME",
  ];

  for (const name of required) {
    if (!process.env[name]?.trim()) {
      console.error(`Missing ${name} in .env.local`);
      process.exitCode = 1;
      return;
    }
  }

  const endpoint = new URL(process.env.R2_ENDPOINT.trim());

  if (
    endpoint.protocol !== "https:" ||
    !endpoint.hostname.endsWith(".r2.cloudflarestorage.com") ||
    endpoint.pathname !== "/" ||
    endpoint.search ||
    endpoint.hash ||
    endpoint.username ||
    endpoint.password
  ) {
    console.error(
      "Use the HTTPS R2 S3 endpoint without a bucket name or query parameters.",
    );
    process.exitCode = 1;
    return;
  }

  const client = new S3Client({
    region: "auto",
    endpoint: endpoint.origin,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID.trim(),
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY.trim(),
    },
  });

  const Bucket = process.env.R2_BUCKET_NAME.trim();
  const Key = `_connection-checks/${randomUUID()}.txt`;
  const contents = "UrbanNest storage connection check";

  try {
    await client.send(
      new PutObjectCommand({
        Bucket,
        Key,
        Body: contents,
        ContentType: "text/plain",
      }),
    );

    console.log("✓ Upload succeeded");

    const result = await client.send(
      new GetObjectCommand({ Bucket, Key }),
    );

    const downloaded = await result.Body?.transformToString();

    if (downloaded !== contents) {
      throw new Error("Test file content did not match.");
    }

    console.log("✓ Read succeeded");
  } catch (error) {
    console.error(
      "R2 check failed:",
      error instanceof Error ? error.name : "UnknownError",
    );
    process.exitCode = 1;
  } finally {
    try {
      await client.send(new DeleteObjectCommand({ Bucket, Key }));
      console.log("✓ Test file cleaned up");
    } catch (error) {
      console.error(
        "Cleanup failed:",
        error instanceof Error ? error.name : "UnknownError",
      );
      console.error(`Remove this test object from R2 if present: ${Key}`);
      process.exitCode = 1;
    }

    client.destroy();
  }

  if (!process.exitCode) {
    console.log("✓ UrbanNest storage is ready");
  }
}

main().catch((error) => {
  console.error(
    "Check failed:",
    error instanceof Error ? error.name : "UnknownError",
  );
  process.exitCode = 1;
});