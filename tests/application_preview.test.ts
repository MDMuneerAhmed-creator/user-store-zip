process.env.USER_STORE_DISABLE_LISTEN = "1";

import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { AddressInfo } from "node:net";
import { app } from "../server.js";
import {
  PROCESSING_MODE_CATALOG,
  SYNTHETIC_APPLICATION_SERVICES,
} from "../src/preview/applicationFixtures.js";

async function withServer(fn: (baseUrl: string) => Promise<void>): Promise<void> {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test("Stage 16A fixtures cover all 5 processing modes and all 16 dynamic component concepts", () => {
  const modes = new Set(SYNTHETIC_APPLICATION_SERVICES.map((s) => s.processingMode));
  for (const mode of ["MANUAL", "AUTOMATIC_API", "AUTOMATIC_LOCAL", "HYBRID", "DISABLED"] as const) {
    assert.ok(modes.has(mode), `Missing processing mode fixture: ${mode}`);
    assert.ok(PROCESSING_MODE_CATALOG[mode].customerDescription.length > 10);
  }

  const incomeSvc = SYNTHETIC_APPLICATION_SERVICES.find((s) => s.slug === "income-certificate-preview");
  assert.ok(incomeSvc);
  const fieldTypes = new Set(incomeSvc.fields.map((f) => f.type));
  for (const expectedType of [
    "text",
    "email",
    "mobile",
    "number",
    "date",
    "textarea",
    "select",
    "radio",
    "checkbox",
    "address",
    "file",
    "section_heading",
    "info_message",
    "consent",
  ] as const) {
    assert.ok(fieldTypes.has(expectedType), `Missing dynamic field type: ${expectedType}`);
  }
  assert.ok(incomeSvc.fields.some((f) => Boolean(f.condition)), "Expected conditional fields");
  assert.ok(incomeSvc.documents.some((d) => Boolean(d.condition)), "Expected conditional documents");
});

test("Stage 16A preview routes render development preview pages, 6-step layout, disabled payment button, and 404 on unknown slug", async () => {
  await withServer(async (baseUrl) => {
    const hubRes = await fetch(`${baseUrl}/preview/apply/`);
    assert.equal(hubRes.status, 200);
    const hubHtml = await hubRes.text();
    assert.ok(hubHtml.includes("DEVELOPMENT PREVIEW"));
    for (const mode of ["MANUAL", "AUTOMATIC_API", "AUTOMATIC_LOCAL", "HYBRID", "DISABLED"]) {
      assert.ok(hubHtml.includes(mode), `Hub page must list ${mode}`);
    }

    const applyRes = await fetch(`${baseUrl}/preview/apply/income-certificate-preview/`);
    assert.equal(applyRes.status, 200);
    const applyHtml = await applyRes.text();
    assert.ok(applyHtml.includes("DEVELOPMENT PREVIEW"));
    assert.ok(applyHtml.includes('data-step-panel="1"'));
    assert.ok(applyHtml.includes('data-step-panel="6"'));
    assert.ok(applyHtml.includes('data-depends-on="incomeSource"'));
    assert.ok(applyHtml.includes('data-dropzone="doc-identity"'));
    assert.ok(applyHtml.includes("Proceed to Secure Payment — Preview Disabled"));
    assert.ok(applyHtml.includes("Illustrative preview pricing only"));
    assert.ok(applyHtml.includes("/static/core/css/applications.css"));
    assert.ok(applyHtml.includes("/static/core/js/application-form.js"));

    const disabledRes = await fetch(`${baseUrl}/preview/apply/aadhaar-biometric-disabled-preview/`);
    assert.equal(disabledRes.status, 200);
    const disabledHtml = await disabledRes.text();
    assert.ok(disabledHtml.includes("Online Application Disabled"));
    assert.equal(disabledHtml.includes('id="usAppNextBtn"'), false);

    const notFoundRes = await fetch(`${baseUrl}/preview/apply/non-existent-preview/`);
    assert.equal(notFoundRes.status, 404);
  });
});

test("Static preview denies real administrator authentication and dashboard access", async () => {
  await withServer(async (baseUrl) => {
    const loginRes = await fetch(`${baseUrl}/admin/login/`);
    assert.equal(loginRes.status, 501);

    const submitRes = await fetch(`${baseUrl}/admin/login/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: "email=synthetic@example.invalid&password=synthetic-test"
    });

    assert.equal(submitRes.status, 501);
    assert.equal(submitRes.headers.get("set-cookie"), null);

    const dashboardRes = await fetch(`${baseUrl}/admin/`);
    assert.equal(dashboardRes.status, 501);
  });
});
