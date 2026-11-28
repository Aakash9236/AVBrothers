-- CreateEnum
CREATE TYPE "OutboxStatus" AS ENUM ('PENDING', 'DISPATCHED', 'FAILED');

-- CreateEnum
CREATE TYPE "FinancialTransactionType" AS ENUM ('CAPTURE', 'REFUND', 'COD_SETTLEMENT');

-- AlterTable
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "hsn_code" VARCHAR(20) DEFAULT '6205';

-- AlterTable
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "invoice_number" VARCHAR(40),
ADD COLUMN IF NOT EXISTS "tax_breakdown" JSONB;

-- AlterTable
ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "tax_paise" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE IF NOT EXISTS "outbox_events" (
    "id" UUID NOT NULL,
    "aggregate_type" VARCHAR(50) NOT NULL,
    "aggregate_id" VARCHAR(100) NOT NULL,
    "event_type" VARCHAR(100) NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "OutboxStatus" NOT NULL DEFAULT 'PENDING',
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "last_error" VARCHAR(500),
    "next_retry_at" TIMESTAMP(3),
    "dispatched_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "outbox_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "financial_transactions" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "payment_id" UUID,
    "refund_id" UUID,
    "type" "FinancialTransactionType" NOT NULL,
    "amount_paise" INTEGER NOT NULL,
    "currency" VARCHAR(10) NOT NULL DEFAULT 'INR',
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "financial_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "orders_invoice_number_key" ON "orders"("invoice_number");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "outbox_events_status_next_retry_at_created_at_idx" ON "outbox_events"("status", "next_retry_at", "created_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "financial_transactions_order_id_idx" ON "financial_transactions"("order_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "financial_transactions_created_at_idx" ON "financial_transactions"("created_at" DESC);

