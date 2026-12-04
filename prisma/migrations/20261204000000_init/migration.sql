-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "role" AS ENUM ('ADMIN', 'USER');

-- CreateEnum
CREATE TYPE "invite_status" AS ENUM ('PENDING', 'OPENED', 'CONNECTED', 'EXPIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "connection_status" AS ENUM ('PENDING', 'CONNECTED', 'DISCONNECTED', 'PERMISSION_FAILED', 'STALLED');

-- CreateEnum
CREATE TYPE "pillar" AS ENUM ('PHYSICAL', 'SLEEP', 'BODY');

-- CreateEnum
CREATE TYPE "biow_device_status" AS ENUM ('PENDING_VERIFICATION', 'ACTIVE', 'UNLINKED', 'REJECTED');

-- CreateEnum
CREATE TYPE "incident_severity" AS ENUM ('INFO', 'WARN', 'ERROR');

-- CreateTable
CREATE TABLE "profiles" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "fullName" TEXT,
    "avatarUrl" TEXT,
    "role" "role" NOT NULL DEFAULT 'USER',
    "rookUserId" TEXT NOT NULL,
    "timeZone" TEXT NOT NULL DEFAULT 'Europe/Madrid',
    "locale" TEXT NOT NULL DEFAULT 'es',
    "sourcePreferences" JSONB,
    "notificationPrefs" JSONB,
    "reminderCount" INTEGER NOT NULL DEFAULT 0,
    "lastReminderAt" TIMESTAMP(3),
    "rookTimeZoneSetAt" TIMESTAMP(3),
    "onboardedAt" TIMESTAMP(3),
    "disabledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invites" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "profileId" UUID,
    "tokenHash" TEXT NOT NULL,
    "status" "invite_status" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "sentCount" INTEGER NOT NULL DEFAULT 1,
    "lastSentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "openedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consents" (
    "id" TEXT NOT NULL,
    "profileId" UUID NOT NULL,
    "version" TEXT NOT NULL,
    "scopes" TEXT[],
    "ip" TEXT,
    "userAgent" TEXT,
    "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "withdrawnAt" TIMESTAMP(3),

    CONSTRAINT "consents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "connections" (
    "id" TEXT NOT NULL,
    "profileId" UUID NOT NULL,
    "dataSource" TEXT NOT NULL,
    "nickname" TEXT,
    "status" "connection_status" NOT NULL DEFAULT 'PENDING',
    "connectedAt" TIMESTAMP(3),
    "lastDataAt" TIMESTAMP(3),
    "lastError" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "biow_devices" (
    "id" TEXT NOT NULL,
    "profileId" UUID NOT NULL,
    "serialNumber" TEXT NOT NULL,
    "model" TEXT,
    "nickname" TEXT,
    "purchasedAt" DATE,
    "proofUrl" TEXT,
    "status" "biow_device_status" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "linkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verifiedAt" TIMESTAMP(3),
    "verifiedById" UUID,
    "rejectReason" TEXT,

    CONSTRAINT "biow_devices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "raw_payloads" (
    "id" TEXT NOT NULL,
    "profileId" UUID,
    "kind" TEXT NOT NULL,
    "rookUserId" TEXT,
    "dataStructure" TEXT,
    "source" TEXT,
    "documentVersion" INTEGER,
    "datetime" TIMESTAMP(3),
    "payload" JSONB NOT NULL,
    "signatureValid" BOOLEAN NOT NULL,
    "processedAt" TIMESTAMP(3),
    "error" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "raw_payloads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_metrics" (
    "id" TEXT NOT NULL,
    "profileId" UUID NOT NULL,
    "date" DATE NOT NULL,
    "pillar" "pillar" NOT NULL,
    "source" TEXT NOT NULL,
    "documentVersion" INTEGER NOT NULL,
    "metrics" JSONB NOT NULL,
    "rawPayloadId" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "health_events" (
    "id" TEXT NOT NULL,
    "profileId" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "pillar" "pillar" NOT NULL,
    "datetime" TIMESTAMP(3) NOT NULL,
    "source" TEXT NOT NULL,
    "documentVersion" INTEGER NOT NULL,
    "data" JSONB NOT NULL,
    "rawPayloadId" TEXT NOT NULL,

    CONSTRAINT "health_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "incidents" (
    "id" TEXT NOT NULL,
    "profileId" UUID,
    "action" TEXT NOT NULL,
    "dataSource" TEXT,
    "severity" "incident_severity" NOT NULL DEFAULT 'WARN',
    "message" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "emailedAt" TIMESTAMP(3),

    CONSTRAINT "incidents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actorId" UUID,
    "action" TEXT NOT NULL,
    "target" TEXT,
    "meta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "profiles_email_key" ON "profiles"("email");

-- CreateIndex
CREATE UNIQUE INDEX "profiles_rookUserId_key" ON "profiles"("rookUserId");

-- CreateIndex
CREATE UNIQUE INDEX "invites_tokenHash_key" ON "invites"("tokenHash");

-- CreateIndex
CREATE INDEX "invites_email_idx" ON "invites"("email");

-- CreateIndex
CREATE INDEX "consents_profileId_idx" ON "consents"("profileId");

-- CreateIndex
CREATE UNIQUE INDEX "connections_profileId_dataSource_key" ON "connections"("profileId", "dataSource");

-- CreateIndex
CREATE UNIQUE INDEX "biow_devices_serialNumber_key" ON "biow_devices"("serialNumber");

-- CreateIndex
CREATE INDEX "biow_devices_profileId_idx" ON "biow_devices"("profileId");

-- CreateIndex
CREATE INDEX "raw_payloads_profileId_dataStructure_datetime_idx" ON "raw_payloads"("profileId", "dataStructure", "datetime");

-- CreateIndex
CREATE INDEX "raw_payloads_receivedAt_idx" ON "raw_payloads"("receivedAt");

-- CreateIndex
CREATE INDEX "daily_metrics_profileId_date_idx" ON "daily_metrics"("profileId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_metrics_profileId_date_pillar_source_key" ON "daily_metrics"("profileId", "date", "pillar", "source");

-- CreateIndex
CREATE INDEX "health_events_profileId_type_datetime_idx" ON "health_events"("profileId", "type", "datetime");

-- CreateIndex
CREATE UNIQUE INDEX "health_events_profileId_type_datetime_source_key" ON "health_events"("profileId", "type", "datetime", "source");

-- CreateIndex
CREATE INDEX "incidents_resolvedAt_createdAt_idx" ON "incidents"("resolvedAt", "createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_actorId_idx" ON "audit_logs"("actorId");

-- AddForeignKey
ALTER TABLE "invites" ADD CONSTRAINT "invites_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consents" ADD CONSTRAINT "consents_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connections" ADD CONSTRAINT "connections_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "biow_devices" ADD CONSTRAINT "biow_devices_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "raw_payloads" ADD CONSTRAINT "raw_payloads_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_metrics" ADD CONSTRAINT "daily_metrics_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_events" ADD CONSTRAINT "health_events_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

