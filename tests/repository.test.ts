import test from "node:test";
import assert from "node:assert";
import { getDataSourceMode, validateDataSourceConfig } from "../src/config/dataSource.js";
import { serviceRepository } from "../src/repositories/serviceRepository.js";
import { productRepository } from "../src/repositories/productRepository.js";
import { portalRepository } from "../src/repositories/portalRepository.js";
import { settingRepository } from "../src/repositories/settingRepository.js";

test("Repository Architecture: Data Source Mode Configuration", () => {
  const mode = getDataSourceMode();
  assert.strictEqual(mode, "static", "Default data source mode in test environment should be static");
  assert.doesNotThrow(() => validateDataSourceConfig());
});

test("Repository Architecture: Service Repository fetches categories, services and promotions", async () => {
  const categories = await serviceRepository.getCategories();
  assert.ok(categories.length > 0, "Categories must not be empty");
  assert.strictEqual(categories.length, 8);

  const services = await serviceRepository.getServices();
  assert.ok(services.length > 0, "Services must not be empty");

  const promos = await serviceRepository.getPromotions();
  assert.ok(promos.length > 0, "Promotions must not be empty");
});

test("Repository Architecture: Product Repository fetches categories and products", async () => {
  const categories = await productRepository.getCategories();
  assert.strictEqual(categories.length, 3);

  const products = await productRepository.getProducts();
  assert.strictEqual(products.length, 4);
});

test("Repository Architecture: Portal Repository fetches official portals", async () => {
  const portals = await portalRepository.getOfficialPortals();
  assert.strictEqual(portals.length, 36);
});

test("Repository Architecture: Setting Repository fetches verified contact info", async () => {
  const contact = await settingRepository.getContactInfo();
  assert.strictEqual(contact.businessName, "User Store");
  assert.strictEqual(contact.email, "userstore548@gmail.com");
  assert.strictEqual(contact.whatsappNumber, "918099299492");
});
