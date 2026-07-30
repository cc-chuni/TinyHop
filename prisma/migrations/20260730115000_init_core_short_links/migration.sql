-- CreateTable
CREATE TABLE "AnonymousOwner" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AnonymousOwner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShortLink" (
    "id" TEXT NOT NULL,
    "alias" TEXT NOT NULL,
    "originalUrl" TEXT NOT NULL,
    "note" TEXT,
    "passwordHash" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ownerId" TEXT NOT NULL,

    CONSTRAINT "ShortLink_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AnonymousOwner_tokenHash_key" ON "AnonymousOwner"("tokenHash");

-- CreateIndex
CREATE INDEX "AnonymousOwner_expiresAt_idx" ON "AnonymousOwner"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "ShortLink_alias_key" ON "ShortLink"("alias");

-- CreateIndex
CREATE INDEX "ShortLink_ownerId_deletedAt_createdAt_idx" ON "ShortLink"("ownerId", "deletedAt", "createdAt");

-- CreateIndex
CREATE INDEX "ShortLink_ownerId_isActive_deletedAt_idx" ON "ShortLink"("ownerId", "isActive", "deletedAt");

-- AddForeignKey
ALTER TABLE "ShortLink" ADD CONSTRAINT "ShortLink_ownerId_fkey"
FOREIGN KEY ("ownerId") REFERENCES "AnonymousOwner"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
