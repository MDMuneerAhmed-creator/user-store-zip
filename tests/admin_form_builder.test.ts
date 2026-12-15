process.env.USER_STORE_DISABLE_LISTEN = "1";

import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { AddressInfo } from "node:net";
import { app } from "../server.js";
import {
  BUILDER_FIELD_PALETTE,
  SENSITIVITY_LABELS,
  SYNTHETIC_ADMIN_FORMS,
  UNCONFIGURED_SYNTHETIC_SERVICES,
  evaluateStructuredConditionGroup,
  summarizeConditionGroup,
} from "../src/preview/adminFormFixtures.js";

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

test("Stage 16B fixtures provide all 16 palette components, version states, sensitivity levels, and unconfigured services", () => {
  const paletteKinds = new Set(BUILDER_FIELD_PALETTE.map((p) => p.kind));
  for (const requiredKind of [
    "text",
    "textarea",
    "email",
    "mobile",
    "number",
    "date",
    "select",
    "radio",
    "checkbox",
    "address",
    "file",
    "consent",
    "section_heading",
    "info_message",
    "conditional_field",
    "document_requirement",
  ] as const) {
    assert.ok(paletteKinds.has(requiredKind), `Missing palette item: ${requiredKind}`);
  }

  const statuses = new Set(SYNTHETIC_ADMIN_FORMS.map((f) => f.status));
  assert.ok(statuses.has("PUBLISHED"));
  assert.ok(statuses.has("DRAFT"));
  assert.ok(statuses.has("ARCHIVED"));
  assert.ok(UNCONFIGURED_SYNTHETIC_SERVICES.length >= 3);

  for (const level of ["PUBLIC", "INTERNAL", "PII_STANDARD", "RESTRICTED_IDENTITY"] as const) {
    assert.ok(SENSITIVITY_LABELS[level].label.length > 0);
  }
});

test("Stage 16B structured conditional logic evaluator supports equals, not_equals, contains, is_empty, is_not_empty, AND, and OR without eval", () => {
  const andGroup = {
    combinator: "AND" as const,
    rules: [
      { id: "r1", field: "communityCategory", operator: "equals" as const, value: "obc" },
      { id: "r2", field: "remarks", operator: "contains" as const, value: "priority" },
      { id: "r3", field: "legacyNote", operator: "is_empty" as const, value: "" },
    ],
  };
  assert.equal(
    evaluateStructuredConditionGroup(andGroup, {
      communityCategory: "obc",
      remarks: "Priority verification",
      legacyNote: "",
    }),
    true,
  );
  assert.equal(
    evaluateStructuredConditionGroup(andGroup, {
      communityCategory: "sc",
      remarks: "Priority verification",
      legacyNote: "",
    }),
    false,
  );

  const orGroup = {
    combinator: "OR" as const,
    rules: [
      { id: "o1", field: "applicantCategory", operator: "not_equals" as const, value: "general" },
      { id: "o2", field: "supportingRef", operator: "is_not_empty" as const, value: "" },
    ],
  };
  assert.equal(evaluateStructuredConditionGroup(orGroup, { applicantCategory: "student", supportingRef: "" }), true);
  assert.equal(evaluateStructuredConditionGroup(orGroup, { applicantCategory: "general", supportingRef: "REF-12" }), true);
  assert.equal(evaluateStructuredConditionGroup(orGroup, { applicantCategory: "general", supportingRef: "" }), false);

  const summary = summarizeConditionGroup(andGroup);
  assert.ok(summary.includes("AND"));
  assert.ok(summary.includes("communityCategory equals"));
});

test("Stage 16B dashboard and visual builder routes render safely and return 404 for unknown slug", async () => {
  await withServer(async (baseUrl) => {
    const dashRes = await fetch(`${baseUrl}/preview/admin/forms/`);
    assert.equal(dashRes.status, 200);
    const dashHtml = await dashRes.text();
    assert.ok(dashHtml.includes("STAGE 16B PREVIEW"));
    assert.ok(dashHtml.includes("Total Service Forms"));
    assert.ok(dashHtml.includes("Published Forms"));
    assert.ok(dashHtml.includes("Draft Forms"));
    assert.ok(dashHtml.includes("Services Without Forms"));
    assert.ok(dashHtml.includes("/static/core/css/admin-form-builder.css"));
    assert.ok(dashHtml.includes("/static/core/js/admin-form-dashboard.js"));

    const builderRes = await fetch(`${baseUrl}/preview/admin/forms/income-certificate-preview/`);
    assert.equal(builderRes.status, 200);
    const builderHtml = await builderRes.text();
    assert.ok(builderHtml.includes("Field Components"));
    assert.ok(builderHtml.includes("Form Canvas &amp; Sections"));
    assert.ok(builderHtml.includes("Field Configuration"));
    assert.ok(builderHtml.includes("Document Requirements Configuration"));
    assert.ok(builderHtml.includes("/static/core/js/admin-form-builder.js"));

    const newRes = await fetch(`${baseUrl}/preview/admin/forms/new/?service=learners-licence-form2`);
    assert.equal(newRes.status, 200);
    const newHtml = await newRes.text();
    assert.ok(newHtml.includes("Learner&#39;s Licence (Form 2) Assistance"));

    const notFoundRes = await fetch(`${baseUrl}/preview/admin/forms/does-not-exist-preview/`);
    assert.equal(notFoundRes.status, 404);
  });
});

test("Stage 16B client scripts contain no eval, new Function, or unsafe HTML injection", () => {
  for (const relPath of [
    "public/static/core/js/admin-form-dashboard.js",
    "public/static/core/js/admin-form-builder.js",
  ]) {
    const content = fs.readFileSync(path.join(process.cwd(), relPath), "utf8");
    assert.equal(/\beval\s*\(/.test(content), false, `Found eval in ${relPath}`);
    assert.equal(/new\s+Function\s*\(/.test(content), false, `Found new Function in ${relPath}`);
    assert.equal(/\.innerHTML\s*=/.test(content), false, `Found innerHTML assignment in ${relPath}`);
  }
});
