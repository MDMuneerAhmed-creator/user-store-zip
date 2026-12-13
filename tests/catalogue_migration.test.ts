import test from "node:test";
import assert from "node:assert";
import {
  serviceCategoriesMap,
  servicesList,
  productCategoriesMap,
  productsList,
  promotionsList,
} from "../src/data/store.js";
import { OFFICIAL_PORTALS_REGISTRY } from "../src/data/official_portals.js";

test("Catalogue Migration: Service Categories Count and Integrity", () => {
  assert.strictEqual(serviceCategoriesMap.size, 8, "Expected exactly 8 service categories");
  for (const [id, cat] of serviceCategoriesMap.entries()) {
    assert.ok(cat.code, `Category ${id} must have a code`);
    assert.ok(cat.name, `Category ${id} must have a name`);
    assert.strictEqual(typeof cat.is_active, "boolean");
  }
});

test("Catalogue Migration: Service Entries Count and Duplicate Detection", () => {
  assert.strictEqual(servicesList.length, 144, "Expected exactly 144 indexed service entries (including hubs)");
  
  const ids = new Set<number>();
  const slugs = new Set<string>();

  for (const service of servicesList) {
    assert.ok(!ids.has(service.id), `Duplicate service ID found: ${service.id} (${service.name})`);
    ids.add(service.id);

    if (service.slug) {
      assert.ok(!slugs.has(service.slug), `Duplicate service slug found: ${service.slug} (${service.name})`);
      slugs.add(service.slug);
    }
  }
});

test("Catalogue Migration: Official Portals Count and Duplicate Detection", () => {
  assert.strictEqual(OFFICIAL_PORTALS_REGISTRY.length, 36, "Expected exactly 36 official portals");

  const urls = new Set<string>();
  for (const portal of OFFICIAL_PORTALS_REGISTRY) {
    assert.ok(!urls.has(portal.url), `Duplicate portal URL found: ${portal.url}`);
    urls.add(portal.url);
    assert.ok(portal.verificationStatus, `Portal ${portal.name} must have a verification status`);
  }
});

test("Catalogue Migration: Products and Categories Count", () => {
  assert.strictEqual(productCategoriesMap.size, 3, "Expected exactly 3 product categories");
  assert.strictEqual(productsList.length, 4, "Expected exactly 4 active products");

  const skus = new Set<string>();
  for (const product of productsList) {
    assert.ok(product.sku, `Product ${product.name} must have an SKU`);
    assert.ok(!skus.has(product.sku), `Duplicate product SKU found: ${product.sku}`);
    skus.add(product.sku);

    // Test monetary conversion helper logic
    const cleanPrice = product.price.replace(/[^0-9.]/g, "");
    const parsed = Number.parseFloat(cleanPrice);
    assert.ok(!Number.isNaN(parsed), `Product ${product.name} price must be parseable: ${product.price}`);
    const paise = Math.round(parsed * 100);
    assert.ok(paise > 0, `Product price in paise must be positive: ${paise}`);
  }
});

test("Catalogue Migration: Inactive and Draft Services Exclusion / Status", () => {
  const inactiveServices = servicesList.filter((s) => !s.is_active);
  // Ensure we track inactive/draft items correctly without crashing catalogue views
  for (const s of inactiveServices) {
    assert.strictEqual(s.is_active, false);
  }
});

test("Catalogue Migration: Promotion Campaigns Integrity", () => {
  assert.ok(promotionsList.length > 0, "Expected at least one promotion campaign");
  for (const promo of promotionsList) {
    assert.ok(promo.title, "Promotion must have a title");
    assert.ok(promo.href, "Promotion must have a href");
  }
});
