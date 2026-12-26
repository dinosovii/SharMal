CREATE TABLE "SupportTicket" (
 "id" SERIAL NOT NULL, "requestId" TEXT NOT NULL, "name" TEXT NOT NULL,
 "email" TEXT NOT NULL, "phone" TEXT NOT NULL DEFAULT '', "subject" TEXT NOT NULL,
 "message" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "SupportTicket_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SupportTicket_requestId_key" ON "SupportTicket"("requestId");
CREATE INDEX "SupportTicket_createdAt_idx" ON "SupportTicket"("createdAt");
