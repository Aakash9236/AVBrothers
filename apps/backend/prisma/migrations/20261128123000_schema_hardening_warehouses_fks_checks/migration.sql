-- CreateTable: warehouses
CREATE TABLE IF NOT EXISTS "warehouses" (
    "id" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "address_line" TEXT,
    "city" VARCHAR(100) NOT NULL,
    "state" VARCHAR(100) NOT NULL,
    "pincode" VARCHAR(20) NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "warehouses_pkey" PRIMARY KEY ("id")
);

-- CreateTable: warehouse_inventories
CREATE TABLE IF NOT EXISTS "warehouse_inventories" (
    "id" UUID NOT NULL,
    "warehouse_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "stock_quantity" INTEGER NOT NULL DEFAULT 0,
    "reserved_quantity" INTEGER NOT NULL DEFAULT 0,
    "rack_location" VARCHAR(60),
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "warehouse_inventories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "warehouses_code_key" ON "warehouses"("code");
CREATE INDEX IF NOT EXISTS "warehouses_is_active_idx" ON "warehouses"("is_active");
CREATE INDEX IF NOT EXISTS "warehouse_inventories_variant_id_idx" ON "warehouse_inventories"("variant_id");
CREATE UNIQUE INDEX IF NOT EXISTS "warehouse_inventories_warehouse_id_variant_id_key" ON "warehouse_inventories"("warehouse_id", "variant_id");

-- Composite operational indexes
CREATE INDEX IF NOT EXISTS "refunds_payment_id_status_idx" ON "refunds"("payment_id", "status");
CREATE INDEX IF NOT EXISTS "shipments_order_id_status_idx" ON "shipments"("order_id", "status");
CREATE INDEX IF NOT EXISTS "return_requests_user_id_status_idx" ON "return_requests"("user_id", "status");

-- Foreign keys (idempotent)
DO $$ BEGIN
    ALTER TABLE "warehouse_inventories"
        ADD CONSTRAINT "warehouse_inventories_warehouse_id_fkey"
        FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "warehouse_inventories"
        ADD CONSTRAINT "warehouse_inventories_variant_id_fkey"
        FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "carts"
        ADD CONSTRAINT "carts_coupon_id_fkey"
        FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "orders"
        ADD CONSTRAINT "orders_coupon_id_fkey"
        FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "financial_transactions"
        ADD CONSTRAINT "financial_transactions_order_id_fkey"
        FOREIGN KEY ("order_id") REFERENCES "orders"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Database-level CHECK constraints for financial, inventory & rating invariants
DO $$ BEGIN
    ALTER TABLE "product_variants"
        ADD CONSTRAINT "chk_variant_prices"
        CHECK ("mrp_paise" >= 0 AND "selling_price_paise" >= 0 AND "selling_price_paise" <= "mrp_paise");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "orders"
        ADD CONSTRAINT "chk_orders_non_negative"
        CHECK ("subtotal_paise" >= 0 AND "discount_paise" >= 0 AND "shipping_paise" >= 0 AND "tax_paise" >= 0 AND "total_paise" >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "cart_items"
        ADD CONSTRAINT "chk_cart_items_qty"
        CHECK ("quantity" > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "order_items"
        ADD CONSTRAINT "chk_order_items_qty"
        CHECK ("quantity" > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "inventory_reservations"
        ADD CONSTRAINT "chk_reservations_qty"
        CHECK ("quantity" > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "reviews"
        ADD CONSTRAINT "chk_reviews_rating"
        CHECK ("rating" >= 1 AND "rating" <= 5);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "payments"
        ADD CONSTRAINT "chk_payments_amount"
        CHECK ("amount_paise" > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "refunds"
        ADD CONSTRAINT "chk_refunds_amount"
        CHECK ("amount_paise" > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "financial_transactions"
        ADD CONSTRAINT "chk_fin_tx_amount"
        CHECK ("amount_paise" > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "warehouse_inventories"
        ADD CONSTRAINT "chk_warehouse_inv_non_negative"
        CHECK ("stock_quantity" >= 0 AND "reserved_quantity" >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
