process.env.USER_STORE_DISABLE_LISTEN = "1";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { AddressInfo } from "node:net";
import { prisma, disconnectDatabase } from "../src/db/client.js";
import { transactionalService } from "../src/services/transactionalService.js";
import { productRepository } from "../src/repositories/productRepository.js";
import { serviceRepository } from "../src/repositories/serviceRepository.js";
import { portalRepository } from "../src/repositories/portalRepository.js";
import { settingRepository } from "../src/repositories/settingRepository.js";
import { app } from "../server.js";
import { seedCatalogue } from "../prisma/seed.js";

const runId = `phase2-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const synthetic = { applicantName: "Integration Test", mobileNumber: "0000000000", email: "phase2-test@example.invalid", notes: "Synthetic integration test record" };
after(async () => { await disconnectDatabase(); });

async function withServer(fn: (url: string) => Promise<void>) {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address() as AddressInfo;
  try { await fn(`http://127.0.0.1:${address.port}`); }
  finally { await new Promise<void>((resolve) => server.close(() => resolve())); }
}

test("integration guard, connectivity and seeded repository CRUD serve database-backed public pages", async () => {
  const [{ db }, categories, products, services, portals] = await Promise.all([
    prisma.$queryRaw<Array<{ db: string }>>`SELECT current_database() AS db`.then((rows) => rows[0]),
    productRepository.getCategories(), productRepository.getProducts(), serviceRepository.getServices(), portalRepository.getOfficialPortals(),
  ]);
  assert.equal(db, "user_store_test_db");
  assert.ok(categories.length > 0 && products.length > 0 && services.length > 0 && portals.length > 0);
  assert.ok(portals.every((portal) => portal.url.startsWith("https://")));
  const product = await prisma.product.findFirstOrThrow({ where: { isActive: true } });
  const service = await prisma.service.findFirstOrThrow({ where: { isActive: true } });
  const originalName = product.name;
  const originalServiceName = service.name;
  const marker = `Database-backed ${runId}`;
  try {
    await prisma.product.update({ where: { id: product.id }, data: { name: marker } });
    await prisma.service.update({ where: { id: service.id }, data: { name: marker } });
    const fromRepository = await productRepository.getProducts();
    assert.ok(fromRepository.some((row) => row.name === marker));
    await withServer(async (base) => {
      const shop = await fetch(`${base}/shop/`);
      assert.equal(shop.status, 200);
      assert.ok((await shop.text()).includes(marker), "shop response must render the row read from PostgreSQL");
      const search = await fetch(`${base}/api/search?q=${encodeURIComponent(marker)}`);
      assert.equal(search.status, 200);
      assert.ok((await search.text()).includes(marker));
      const serviceList = await fetch(`${base}/services/?q=${encodeURIComponent(marker)}`);
      assert.equal(serviceList.status, 200);
      assert.ok((await serviceList.text()).includes(marker), "service response must render the row read from PostgreSQL");
      for (const route of ["/", "/services/", "/services/csc/", "/services/rto/", "/services/id-cards/", "/services/printing/", "/services/card-pdf/", "/services/card-pdf/digital-document-printing/", "/services/banking-utility/", "/services/agriculture/", "/shop/", "/search/?q=PAN", "/track/", "/track/pan-application-status/", "/contact/", "/robots.txt", "/sitemap.xml", "/api/health", "/api/ready"]) {
        assert.equal((await fetch(`${base}${route}`)).status, 200, `public route ${route}`);
      }
      assert.ok(await (await fetch(`${base}/`)).text().then((html) => html.includes(marker)), "homepage should render the PostgreSQL product record");
      const categoryRoutes: Record<string, string> = { csc: "services/csc", rto: "services/rto", id_cards: "services/id-cards", xerox: "services/printing", cards: "services/card-pdf", banking: "services/banking-utility", agriculture: "services/agriculture", tracking: "track" };
      for (const [code, prefix] of Object.entries(categoryRoutes)) {
        const entry = services.find((row) => row.category.code === code && row.slug && !row.slug.startsWith("service-"));
        if (!entry?.slug) continue;
        const response = await fetch(`${base}/${prefix}/${entry.slug}/`, { redirect: "manual" });
        assert.ok([200, 301].includes(response.status), `detail page ${code}/${entry.slug}`);
      }
      const ready = await (await fetch(`${base}/api/ready`)).json() as { status: string; mode: string };
      assert.deepEqual(ready, { status: "ready", mode: "postgres" });
      assert.equal((await fetch(`${base}/services/agriculture/pm-kisan-new-registration/`, { redirect: "manual" })).status, 301);
      const contact = await settingRepository.getContactInfo();
      const contactHtml = await (await fetch(`${base}/contact/`)).text();
      assert.ok(contactHtml.includes(contact.phoneDisplay), "contact details should be sourced from the database setting");
      const trackHtml = await (await fetch(`${base}/track/`)).text();
      assert.ok(portals.some((portal) => trackHtml.includes(portal.url)), "tracking page should expose a portal URL from the PostgreSQL registry");
    });
  } finally {
    await prisma.product.update({ where: { id: product.id }, data: { name: originalName } });
    await prisma.service.update({ where: { id: service.id }, data: { name: originalServiceName } });
  }
});

test("transaction rollback leaves no partial writes", async () => {
  const key = `${runId}-rollback`;
  await assert.rejects(() => prisma.$transaction(async (tx) => {
    await tx.processingJob.create({ data: { jobType: "integration-test", payloadJson: key } });
    throw new Error("expected rollback");
  }));
  assert.equal(await prisma.processingJob.count({ where: { payloadJson: key } }), 0);
});

test("concurrent idempotent application creation returns one record and rejects key conflicts", async () => {
  const service = await prisma.service.findFirstOrThrow();
  const input = { serviceId: service.id, applicationNumber: `${runId}-app`, ...synthetic };
  const rows = await Promise.all(Array.from({ length: 6 }, () => transactionalService.createApplication(input)));
  assert.equal(new Set(rows.map((row) => row.id)).size, 1);
  assert.equal(await prisma.serviceApplication.count({ where: { applicationNumber: input.applicationNumber } }), 1);
  await assert.rejects(() => transactionalService.createApplication({ ...input, notes: "conflicting payload" }), /conflicts/);
});

test("application status transitions are validated and duplicate background jobs are suppressed", async () => {
  const service = await prisma.service.findFirstOrThrow();
  const application = await transactionalService.createApplication({ serviceId: service.id, applicationNumber: `${runId}-status`, ...synthetic });
  await assert.rejects(() => transactionalService.updateApplicationStatus({ applicationId: application.id, newStatus: "completed" }), /not permitted/);
  const changed = await transactionalService.updateApplicationStatus({ applicationId: application.id, newStatus: "under_review" });
  assert.equal(changed.status, "under_review");
  const jobInput = { jobType: "integration-test", payload: { synthetic: runId }, dedupeKey: `${runId}-job` };
  const [jobA, jobB] = await Promise.all([transactionalService.createBackgroundJob(jobInput), transactionalService.createBackgroundJob(jobInput)]);
  assert.equal(jobA.id, jobB.id);
  await assert.rejects(() => transactionalService.createBackgroundJob({ ...jobInput, payload: { synthetic: "different" } }), /conflicts/);
});

test("concurrent inventory adjustments are atomic and cannot create negative stock", async () => {
  const category = await prisma.productCategory.findFirstOrThrow();
  const product = await prisma.product.create({ data: { categoryId: category.id, name: runId, slug: `${runId}-inventory`, sku: `${runId}-inventory`, description: "synthetic", price: "1.00", pricePaise: 100, stockQuantity: 1 } });
  const results = await Promise.allSettled([1, 2].map(() => transactionalService.adjustInventory({ productId: product.id, changeQty: -1, movementType: "integration_test" })));
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).stockQuantity, 0);
  await prisma.product.delete({ where: { id: product.id } });
});

test("concurrent refund requests cannot exceed captured payment and are idempotent", async () => {
  const unconfirmed = await prisma.paymentTransaction.create({ data: { referenceType: "test", referenceId: 1, amountPaise: 1000, provider: "test-only", providerOrderId: `${runId}-unconfirmed` } });
  await assert.rejects(() => transactionalService.recordRefund({ transactionId: unconfirmed.id, refundAmountPaise: 100, reason: "synthetic test", idempotencyKey: `${runId}-unconfirmed-refund` }), /confirmed/);
  const payment = await prisma.paymentTransaction.create({ data: { referenceType: "test", referenceId: 1, amountPaise: 1000, provider: "test-only", providerOrderId: `${runId}-refund`, status: "success", verifiedAt: new Date() } });
  const attempt = (key: string) => transactionalService.recordRefund({ transactionId: payment.id, refundAmountPaise: 700, reason: "synthetic test", idempotencyKey: key });
  const results = await Promise.allSettled([attempt(`${runId}-refund-a`), attempt(`${runId}-refund-b`)]);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal(await prisma.refund.count({ where: { transactionId: payment.id } }), 1);
  const existing = await prisma.refund.findFirstOrThrow({ where: { transactionId: payment.id } });
  const replay = await transactionalService.recordRefund({ transactionId: payment.id, refundAmountPaise: 700, reason: "synthetic test", idempotencyKey: existing.idempotencyKey });
  assert.equal(replay.id, existing.id);
  await assert.rejects(() => transactionalService.recordRefund({ transactionId: payment.id, refundAmountPaise: 100, reason: "different", idempotencyKey: existing.idempotencyKey }), /conflicts/);
  assert.equal((await prisma.paymentTransaction.findUniqueOrThrow({ where: { id: payment.id } })).status, "success", "recording a request must not simulate a completed refund");
});

test("concurrent service price updates leave exactly one active price", async () => {
  const category = await prisma.serviceCategory.findFirstOrThrow();
  const service = await prisma.service.create({ data: { categoryId: category.id, name: runId, slug: `${runId}-price`, description: "synthetic", indicativeFee: "", processingMode: "MANUAL", processingModeDisplay: "Manual", requiredDocuments: "None" } });
  await Promise.all([100, 200, 300].map((amount) => transactionalService.updateServicePricing({ serviceId: service.id, governmentFeePaise: amount, storeFeePaise: 0, apiCostPaise: 0, totalCustomerPaise: amount })));
  assert.equal(await prisma.servicePrice.count({ where: { serviceId: service.id, isActive: true } }), 1);
  assert.equal(await prisma.servicePriceHistory.count({ where: { serviceId: service.id } }), 3);
  await prisma.service.delete({ where: { id: service.id } });
});

test("payment amount mismatch is rejected and confirmation needs provider evidence", async () => {
  const payment = await prisma.paymentTransaction.create({ data: { referenceType: "test", referenceId: 1, amountPaise: 600, provider: "test-only", providerOrderId: `${runId}-payment` } });
  await assert.rejects(() => transactionalService.confirmPayment({ providerOrderId: payment.providerOrderId, providerPaymentId: "synthetic-payment", amountPaise: 601 }), /amount mismatch/);
  await assert.rejects(() => transactionalService.confirmPayment({ providerOrderId: payment.providerOrderId, providerPaymentId: "synthetic-payment", amountPaise: 600 }), /disabled until a trusted provider verifier/);
  assert.equal((await prisma.paymentTransaction.findUniqueOrThrow({ where: { id: payment.id } })).status, "created");
});

test("database foreign keys, monetary checks, sequence sync, and append-only audit history hold", async () => {
  await assert.rejects(() => prisma.inventoryMovement.create({ data: { productId: 2147483000, changeQty: 1, movementType: "integration_test" } }));
  const product = await prisma.product.findFirstOrThrow();
  await assert.rejects(() => prisma.product.update({ where: { id: product.id }, data: { stockQuantity: -1 } }));
  const service = await prisma.service.findFirstOrThrow();
  await assert.rejects(() => prisma.servicePrice.create({ data: { serviceId: service.id, governmentFeePaise: -1, storeFeePaise: 0, apiCostPaise: 0, totalCustomerPaise: 0, isActive: false } }));
  const sequence = await prisma.$queryRaw<Array<{ next_id: bigint; max_id: number }>>`SELECT nextval(pg_get_serial_sequence('public.products', 'id')) AS next_id, (SELECT COALESCE(MAX(id), 0) FROM products) AS max_id`;
  assert.ok(Number(sequence[0].next_id) > sequence[0].max_id, "sequences must advance beyond explicit imported IDs");
  const audit = await prisma.auditLog.create({ data: { action: "integration-test", entityType: "synthetic", oldValuesJson: "{}", newValuesJson: "{}" } });
  await assert.rejects(() => prisma.auditLog.delete({ where: { id: audit.id } }));
});

test("repeated seed preserves administrator changes and catalogue record counts", async () => {
  const product = await prisma.product.findFirstOrThrow({ where: { isActive: true } });
  const service = await prisma.service.findFirstOrThrow({ where: { isActive: true } });
  const category = await prisma.serviceCategory.findFirstOrThrow({ where: { isActive: true } });
  const portal = await prisma.officialPortal.findFirstOrThrow();
  const beforeCount = await prisma.product.count();
  const original = { name: product.name, description: product.description, price: product.price, stockQuantity: product.stockQuantity, isActive: product.isActive };
  const originalService = { name: service.name, description: service.description, indicativeFee: service.indicativeFee, isActive: service.isActive };
  const originalCategory = { name: category.name, description: category.description, isActive: category.isActive };
  const originalPortal = { name: portal.name, verificationStatus: portal.verificationStatus, notes: portal.notes };
  const admin = { name: `${runId}-admin`, description: "admin description", price: "123.45", pricePaise: 12345, stockQuantity: product.stockQuantity + 17, isActive: false };
  const serviceAdmin = { name: `${runId}-service-admin`, description: "service admin description", indicativeFee: "admin fee", isActive: false };
  const categoryAdmin = { name: `${runId}-category-admin`, description: "category admin description", isActive: false };
  const portalAdmin = { name: `${runId}-portal-admin`, verificationStatus: "ADMIN_REVIEW", notes: "admin portal note" };
  await prisma.product.update({ where: { id: product.id }, data: admin });
  await prisma.service.update({ where: { id: service.id }, data: serviceAdmin });
  await prisma.serviceCategory.update({ where: { id: category.id }, data: categoryAdmin });
  await prisma.officialPortal.update({ where: { id: portal.id }, data: portalAdmin });
  try {
    await seedCatalogue();
    const preserved = await prisma.product.findUniqueOrThrow({ where: { id: product.id } });
    assert.equal(preserved.name, admin.name);
    assert.equal(preserved.description, admin.description);
    assert.equal(preserved.price, admin.price);
    assert.equal(preserved.pricePaise, admin.pricePaise);
    assert.equal(preserved.stockQuantity, admin.stockQuantity);
    assert.equal(preserved.isActive, admin.isActive);
    const preservedService = await prisma.service.findUniqueOrThrow({ where: { id: service.id } });
    assert.deepEqual({ name: preservedService.name, description: preservedService.description, indicativeFee: preservedService.indicativeFee, isActive: preservedService.isActive }, serviceAdmin);
    const preservedCategory = await prisma.serviceCategory.findUniqueOrThrow({ where: { id: category.id } });
    assert.deepEqual({ name: preservedCategory.name, description: preservedCategory.description, isActive: preservedCategory.isActive }, categoryAdmin);
    const preservedPortal = await prisma.officialPortal.findUniqueOrThrow({ where: { id: portal.id } });
    assert.deepEqual({ name: preservedPortal.name, verificationStatus: preservedPortal.verificationStatus, notes: preservedPortal.notes }, portalAdmin);
    assert.equal(await prisma.product.count(), beforeCount);
  } finally {
    await prisma.product.update({ where: { id: product.id }, data: { ...original, pricePaise: product.pricePaise } });
    await prisma.service.update({ where: { id: service.id }, data: originalService });
    await prisma.serviceCategory.update({ where: { id: category.id }, data: originalCategory });
    await prisma.officialPortal.update({ where: { id: portal.id }, data: originalPortal });
  }
});
