-- CreateTable
CREATE TABLE "PropertyDeletionJob" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "objectKeys" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PropertyDeletionJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PropertyDeletionJob_userId_createdAt_idx" ON "PropertyDeletionJob"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "PropertyDeletionJob" ADD CONSTRAINT "PropertyDeletionJob_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
