-- Phase 2 database hardening. The original migration is intentionally immutable.
ALTER TABLE "refunds" ADD COLUMN "idempotency_key" TEXT;
UPDATE "refunds" SET "idempotency_key" = 'legacy-refund-' || "id"::text WHERE "idempotency_key" IS NULL;
ALTER TABLE "refunds" ALTER COLUMN "idempotency_key" SET NOT NULL;
CREATE UNIQUE INDEX "refunds_idempotency_key_key" ON "refunds"("idempotency_key");

ALTER TABLE "processing_jobs" ADD COLUMN "dedupe_key" TEXT;
CREATE UNIQUE INDEX "processing_jobs_dedupe_key_key" ON "processing_jobs"("dedupe_key");

CREATE UNIQUE INDEX "service_prices_one_active_per_service_key"
  ON "service_prices"("service_id") WHERE "is_active" = TRUE;

ALTER TABLE "service_prices" ADD CONSTRAINT "service_prices_amounts_nonnegative_check"
  CHECK ("government_fee_paise" >= 0 AND "store_fee_paise" >= 0 AND "api_cost_paise" >= 0 AND "total_customer_paise" >= 0);
ALTER TABLE "service_price_history" ADD CONSTRAINT "service_price_history_amounts_nonnegative_check"
  CHECK ("government_fee_paise" >= 0 AND "store_fee_paise" >= 0 AND "api_cost_paise" >= 0 AND "total_customer_paise" >= 0);
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_amount_nonnegative_check" CHECK ("amount_paise" >= 0);
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_amount_positive_check" CHECK ("refund_amount_paise" > 0);
ALTER TABLE "products" ADD CONSTRAINT "products_price_stock_nonnegative_check" CHECK ("price_paise" >= 0 AND "stock_quantity" >= 0);
ALTER TABLE "product_orders" ADD CONSTRAINT "product_orders_amount_nonnegative_check" CHECK ("total_amount_paise" >= 0);
ALTER TABLE "product_order_items" ADD CONSTRAINT "product_order_items_amount_quantity_check"
  CHECK ("quantity" > 0 AND "unit_price_paise" >= 0 AND "subtotal_paise" >= 0);
ALTER TABLE "api_providers" ADD CONSTRAINT "api_providers_balance_nonnegative_check" CHECK ("balance_paise" >= 0);
ALTER TABLE "api_usage_records" ADD CONSTRAINT "api_usage_records_cost_nonnegative_check" CHECK ("cost_paise" >= 0 AND "execution_time_ms" >= 0);
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_nonzero_change_check" CHECK ("change_qty" <> 0);
ALTER TABLE "service_applications" ADD CONSTRAINT "service_applications_status_check"
  CHECK ("status" IN ('submitted','under_review','waiting_documents','in_progress','completed','rejected','cancelled'));
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_status_check"
  CHECK ("status" IN ('created','pending','success','failed','refunded','partially_refunded'));
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_status_check"
  CHECK ("status" IN ('requested','processing','completed','failed','rejected','cancelled'));
ALTER TABLE "processing_jobs" ADD CONSTRAINT "processing_jobs_attempts_check" CHECK ("attempts" >= 0 AND "max_attempts" > 0);

-- Explicit catalogue identifiers were imported; advance every serial sequence to its table maximum.
DO $$
DECLARE row RECORD;
BEGIN
  FOR row IN
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public' AND column_default LIKE 'nextval(%'
  LOOP
    EXECUTE format(
      'SELECT setval(pg_get_serial_sequence(%L, %L), COALESCE(MAX(%I), 1), MAX(%I) IS NOT NULL) FROM %I.%I',
      'public.' || row.table_name, row.column_name, row.column_name, row.column_name, 'public', row.table_name
    );
  END LOOP;
END $$;

-- Audit and status history is append-only.
CREATE FUNCTION prevent_audit_history_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit and status history records are append-only';
END $$;
CREATE TRIGGER audit_logs_append_only BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_history_mutation();
CREATE TRIGGER application_status_history_append_only BEFORE UPDATE OR DELETE ON "application_status_history"
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_history_mutation();
