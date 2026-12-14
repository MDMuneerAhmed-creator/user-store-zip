import test from "node:test";
import assert from "node:assert/strict";
import { classifyRouteAccess, safeLocalRedirect } from "../src/auth/routeAccessPolicy.js";
import { summarizeUserAgent } from "../src/auth/deviceSummary.js";

test("route access policy keeps the approved public catalogue and site journeys public", () => {
  for (const path of ["/", "/shop/", "/services/", "/services/csc/example/", "/track/example/", "/search/", "/api/search", "/contact/"]) {
    assert.equal(classifyRouteAccess("GET", path), "PUBLIC", path);
  }
});

test("guest and customer routes are explicitly separated", () => {
  assert.equal(classifyRouteAccess("GET", "/login/"), "GUEST");
  assert.equal(classifyRouteAccess("POST", "/register/"), "GUEST");
  assert.equal(classifyRouteAccess("GET", "/account/"), "CUSTOMER");
  assert.equal(classifyRouteAccess("POST", "/account/sessions/7/revoke/"), "CUSTOMER");
  assert.equal(classifyRouteAccess("POST", "/auth/google/unlink"), "CUSTOMER");
});

test("administrator route policy separates operations and super-admin controls", () => {
  assert.equal(classifyRouteAccess("GET", "/admin/"), "ADMIN");
  assert.equal(classifyRouteAccess("GET", "/admin/sessions/"), "ADMIN");
  assert.equal(classifyRouteAccess("POST", "/admin/roles/"), "SUPER_ADMIN");
  assert.equal(classifyRouteAccess("GET", "/admin/security/"), "SUPER_ADMIN");
});

test("route policy denies unclassified future paths and unsafe writes below public prefixes", () => {
  assert.equal(classifyRouteAccess("GET", "/future/private-data/"), "UNCLASSIFIED");
  assert.equal(classifyRouteAccess("POST", "/services/submit-application/"), "UNCLASSIFIED");
  assert.equal(classifyRouteAccess("DELETE", "/shop/"), "UNCLASSIFIED");
});

test("return paths accept local destinations only and reject auth loops, protocol-relative, and malformed values", () => {
  assert.equal(safeLocalRedirect("/account/sessions/?tab=active"), "/account/sessions/?tab=active");
  assert.equal(safeLocalRedirect("https://attacker.invalid/"), "/account/");
  assert.equal(safeLocalRedirect("//attacker.invalid/"), "/account/");
  assert.equal(safeLocalRedirect("/login/?returnTo=/"), "/account/");
  assert.equal(safeLocalRedirect("/admin/login/"), "/account/");
  assert.equal(safeLocalRedirect("/\r\nLocation: https://attacker.invalid"), "/account/");
});

test("device summaries identify realistic macOS, Windows, Android, and iOS browsers without exposing raw agents", () => {
  assert.equal(summarizeUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15"), "Safari on macOS");
  assert.equal(summarizeUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36"), "Chrome on Windows");
  assert.equal(summarizeUserAgent("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36"), "Chrome on Android");
  assert.equal(summarizeUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"), "Safari on iOS");
});

test("incomplete, unknown, and overlong user agents keep generic labels", () => {
  assert.equal(summarizeUserAgent(null), "Unknown device");
  assert.equal(summarizeUserAgent("Mozilla Macintosh Safari/605.1.15"), "Unknown device");
  assert.equal(summarizeUserAgent("x".repeat(513)), "Unknown device");
});
