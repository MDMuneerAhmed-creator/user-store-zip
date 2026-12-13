# User Store — Transaction Management & Concurrency Architecture

**Transaction Engine**: PostgreSQL ACID Transactions via Prisma Client (`prisma.$transaction`).
**Monetary Standard**: Integer Paise (`_paise`) to eliminate floating-point rounding errors.

---

## 1. Atomicity & Rollback Guarantees
All multi-step financial and operational updates (e.g. confirming payments, recording refunds, adjusting inventory, changing application statuses) execute inside isolated Prisma transactions. If any step fails, the entire transaction rolls back atomically.

---

## 2. Idempotency Mechanisms
To prevent duplicate state changes from retried HTTP requests or webhook deliveries:
- **Applications**: `applicationNumber` has a unique constraint; duplicate submissions return the existing application record.
- **Payments**: `providerOrderId` and `providerPaymentId` have unique constraints; duplicate payment confirmations return the settled transaction without double-crediting.
- **Webhooks**: `eventId` enforces idempotent processing of gateway webhook events.

---

## 3. Concurrency & Financial Integrity
- **Inventory Protection**: Stock adjustments check that resulting stock cannot drop below zero (`stock_quantity >= 0`).
- **Refund Validation**: Refund amounts are validated against available captured payment amounts (`refund_amount_paise <= available_to_refund`).
- **Status Separation**: Application operational status (`ServiceApplication.status`) and payment settlement status (`PaymentTransaction.status`) are maintained independently.
- **External API Safety**: Database transactions are never held open while awaiting external HTTP API calls.

---

## 4. Seed Overwrite Protection
Repeated execution of the seed migration (`prisma/seed.ts`) uses conditional create/update logic that preserves administrator-modified prices, stock levels, and custom descriptions.
