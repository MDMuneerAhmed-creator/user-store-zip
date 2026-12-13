import { executeTransaction } from "../db/transactions.js";
import { redactSecrets, sanitizeLogMessage } from "../utils/security.js";

const APP_TRANSITIONS: Record<string, readonly string[]> = {
  submitted: ["under_review", "cancelled"],
  under_review: ["waiting_documents", "in_progress", "rejected", "cancelled"],
  waiting_documents: ["under_review", "in_progress", "cancelled"],
  in_progress: ["completed", "rejected", "cancelled"],
  completed: [], rejected: [], cancelled: [],
};
const assertPaise = (amount: number, field: string) => {
  if (!Number.isSafeInteger(amount) || amount < 0) throw new Error(`${field} must be a nonnegative integer number of paise`);
};
const sameApplication = (a: any, b: any) =>
  a.serviceId === b.serviceId && a.formVersionId === (b.formVersionId ?? null) &&
  a.applicantName === b.applicantName && a.mobileNumber === b.mobileNumber &&
  a.email === b.email && a.notes === b.notes;

export const transactionalService = {
  async createApplication(input: { serviceId: number; applicationNumber: string; applicantName: string; mobileNumber: string; email: string; notes: string; formVersionId?: number }) {
    if (!input.applicationNumber.trim()) throw new Error("Application idempotency identifier is required");
    return executeTransaction(async (tx) => {
      const existing = await tx.serviceApplication.findUnique({ where: { applicationNumber: input.applicationNumber } });
      if (existing) {
        if (!sameApplication(existing, input)) throw new Error("Idempotency identifier conflicts with a different application payload");
        return existing;
      }
      const application = await tx.serviceApplication.create({ data: { ...input, status: "submitted" } });
      await tx.applicationStatusHistory.create({ data: { applicationId: application.id, previousStatus: "none", newStatus: "submitted", notes: "Initial application submission" } });
      return application;
    });
  },

  async updateServicePricing(input: { serviceId: number; governmentFeePaise: number; storeFeePaise: number; apiCostPaise: number; totalCustomerPaise: number; changedByUserId?: number; changeReason?: string }) {
    for (const [key, value] of Object.entries(input).filter(([k]) => k.endsWith("Paise"))) assertPaise(value as number, key);
    return executeTransaction(async (tx) => {
      // Serializable isolation plus the partial unique index makes concurrent updates safe.
      await tx.service.findUniqueOrThrow({ where: { id: input.serviceId }, select: { id: true } });
      await tx.servicePrice.updateMany({ where: { serviceId: input.serviceId, isActive: true }, data: { isActive: false, effectiveTo: new Date() } });
      const price = await tx.servicePrice.create({ data: { serviceId: input.serviceId, governmentFeePaise: input.governmentFeePaise, storeFeePaise: input.storeFeePaise, apiCostPaise: input.apiCostPaise, totalCustomerPaise: input.totalCustomerPaise, isActive: true, effectiveFrom: new Date() } });
      await tx.servicePriceHistory.create({ data: { servicePriceId: price.id, serviceId: input.serviceId, governmentFeePaise: input.governmentFeePaise, storeFeePaise: input.storeFeePaise, apiCostPaise: input.apiCostPaise, totalCustomerPaise: input.totalCustomerPaise, changedByUserId: input.changedByUserId, changeReason: input.changeReason || "Price updated by administrator" } });
      return price;
    });
  },

  async updateApplicationStatus(input: { applicationId: number; newStatus: string; changedByUserId?: number; notes?: string }) {
    return executeTransaction(async (tx) => {
      const app = await tx.serviceApplication.findUnique({ where: { id: input.applicationId } });
      if (!app) throw new Error("Application not found");
      if (app.status === input.newStatus) return app;
      if (!APP_TRANSITIONS[app.status]?.includes(input.newStatus)) throw new Error(`Application status transition ${app.status} -> ${input.newStatus} is not permitted`);
      const updated = await tx.serviceApplication.update({ where: { id: app.id }, data: { status: input.newStatus } });
      await tx.applicationStatusHistory.create({ data: { applicationId: app.id, previousStatus: app.status, newStatus: input.newStatus, changedByUserId: input.changedByUserId, notes: input.notes } });
      return updated;
    });
  },

  async confirmPayment(input: { providerOrderId: string; providerPaymentId: string; amountPaise: number }) {
    assertPaise(input.amountPaise, "Payment amount");
    return executeTransaction(async (tx) => {
      const transaction = await tx.paymentTransaction.findUnique({ where: { providerOrderId: input.providerOrderId } });
      if (!transaction) throw new Error("Payment transaction not found for order ID");
      if (transaction.amountPaise !== input.amountPaise) throw new Error("Payment amount mismatch detected");
      throw new Error("Payment confirmation is disabled until a trusted provider verifier is configured");
    });
  },

  async recordRefund(input: { transactionId: number; refundAmountPaise: number; reason: string; idempotencyKey: string }) {
    assertPaise(input.refundAmountPaise, "Refund amount");
    if (input.refundAmountPaise === 0 || !input.idempotencyKey.trim()) throw new Error("Refund amount and idempotency identifier are required");
    return executeTransaction(async (tx) => {
      const existing = await tx.refund.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
      if (existing) {
        if (existing.transactionId !== input.transactionId || existing.refundAmountPaise !== input.refundAmountPaise || existing.reason !== input.reason) throw new Error("Refund idempotency identifier conflicts with a different payload");
        return existing;
      }
      const payment = await tx.paymentTransaction.findUnique({ where: { id: input.transactionId } });
      if (!payment) throw new Error("Payment transaction not found");
      if (!["success", "partially_refunded"].includes(payment.status) || !payment.verifiedAt) throw new Error("Refund requires a confirmed, verified payment");
      const refunds = await tx.refund.findMany({ where: { transactionId: payment.id, status: { in: ["requested", "processing", "completed"] } }, select: { refundAmountPaise: true } });
      const totalRequested = refunds.reduce((sum, row) => sum + row.refundAmountPaise, 0);
      if (input.refundAmountPaise > payment.amountPaise - totalRequested) throw new Error("Refund amount exceeds available captured amount");
      // A request is recorded for an external provider; this code never claims a refund was executed.
      return tx.refund.create({ data: { transactionId: payment.id, refundAmountPaise: input.refundAmountPaise, reason: input.reason, status: "requested", idempotencyKey: input.idempotencyKey } });
    });
  },

  async adjustInventory(input: { productId: number; changeQty: number; movementType: string; referenceType?: string; referenceId?: number; notes?: string }) {
    if (!Number.isSafeInteger(input.changeQty) || input.changeQty === 0) throw new Error("Inventory adjustment must be a nonzero integer quantity");
    return executeTransaction(async (tx) => {
      const where = input.changeQty < 0 ? { id: input.productId, stockQuantity: { gte: -input.changeQty } } : { id: input.productId };
      const updated = await tx.product.updateMany({ where, data: { stockQuantity: { increment: input.changeQty } } });
      if (!updated.count) {
        const exists = await tx.product.findUnique({ where: { id: input.productId }, select: { id: true } });
        if (!exists) throw new Error("Product not found");
        throw new Error("Insufficient stock: inventory cannot drop below zero");
      }
      const product = await tx.product.findUniqueOrThrow({ where: { id: input.productId } });
      await tx.inventoryMovement.create({ data: { productId: input.productId, changeQty: input.changeQty, movementType: input.movementType, referenceType: input.referenceType, referenceId: input.referenceId, notes: input.notes } });
      return product;
    });
  },

  async createBackgroundJob(input: { jobType: string; payload: Record<string, unknown>; dedupeKey?: string }) {
    return executeTransaction(async (tx) => {
      const key = input.dedupeKey?.trim();
      if (key) {
          const payloadJson = JSON.stringify(redactSecrets(input.payload, true));
        const existing = await tx.processingJob.upsert({
          where: { dedupeKey: key },
          create: { jobType: input.jobType, payloadJson, dedupeKey: key, status: "queued" },
          update: {},
        });
        if (existing.jobType !== input.jobType || existing.payloadJson !== payloadJson) throw new Error("Background job dedupe identifier conflicts with a different payload");
        return existing;
      }
      return tx.processingJob.create({ data: { jobType: input.jobType, payloadJson: JSON.stringify(redactSecrets(input.payload, true)), dedupeKey: null, status: "queued" } });
    });
  },

  async recordApiUsage(input: { apiProviderId: number; serviceId?: number; applicationId?: number; requestPayloadHash: string; responseStatus: number; costPaise: number; executionTimeMs: number; errorMessage?: string }) {
    assertPaise(input.costPaise, "API cost");
    return executeTransaction((tx) => tx.apiUsageRecord.create({ data: { ...input, errorMessage: input.errorMessage ? sanitizeLogMessage(input.errorMessage).slice(0, 1000) : undefined } }));
  },

  async createAuditLog(input: { userId?: number; action: string; entityType: string; entityId?: number; oldValues?: unknown; newValues?: unknown; ipAddress?: string }) {
    return executeTransaction((tx) => tx.auditLog.create({ data: { userId: input.userId, action: sanitizeLogMessage(input.action), entityType: input.entityType, entityId: input.entityId, oldValuesJson: input.oldValues ? JSON.stringify(redactSecrets(input.oldValues, true)) : null, newValuesJson: input.newValues ? JSON.stringify(redactSecrets(input.newValues, true)) : null, ipAddress: input.ipAddress ? "[REDACTED]" : null } }));
  },
};
