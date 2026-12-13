import test from "node:test";
import assert from "node:assert/strict";
import { OFFICIAL_PORTALS_REGISTRY } from "../src/data/official_portals.js";

test("official portals registry contains required government authorities and secure HTTPS URLs", () => {
  assert.ok(OFFICIAL_PORTALS_REGISTRY.length >= 10);

  for (const portal of OFFICIAL_PORTALS_REGISTRY) {
    assert.ok(portal.id.length > 0);
    assert.ok(portal.portalName.length > 0);
    assert.ok(portal.authority.length > 0);
    assert.ok(portal.url.startsWith("https://"));
    assert.ok(portal.verificationSource.length > 0);
    assert.ok(
      ["VERIFIED_WORKING", "VERIFIED_RESTRICTED", "TEMPORARILY_UNAVAILABLE", "BROKEN", "UNVERIFIED", "UNSAFE"].includes(
        portal.verificationStatus,
      ),
    );
    assert.ok(portal.serviceCategories.length > 0);
  }
});

test("official portals registry includes Protean PAN, Voter ECI, and UIDAI Aadhaar portals", () => {
  const ids = OFFICIAL_PORTALS_REGISTRY.map((p) => p.id);
  assert.ok(ids.includes("protean_pan"));
  assert.ok(ids.includes("utiitsl_pan"));
  assert.ok(ids.includes("voter_service_eci"));
  assert.ok(ids.includes("uidai_portal"));
  assert.ok(ids.includes("myaadhaar_portal"));
  assert.ok(ids.includes("sarathi_parivahan"));
  assert.ok(ids.includes("vahan_parivahan"));
  assert.ok(ids.includes("assam_sewasetu"));
  assert.ok(ids.includes("apdcl_portal"));
  assert.ok(ids.includes("jeevan_pramaan"));
  assert.ok(ids.includes("pmjdy_portal"));
  assert.ok(ids.includes("mylpg_portal"));
  assert.ok(ids.includes("rbi_portal"));
  assert.ok(ids.includes("pmkisan_portal"));
  assert.ok(ids.includes("pmfby_portal"));
  assert.ok(ids.includes("ilrms_portal"));
  assert.ok(ids.includes("basundhara_portal"));
  assert.ok(ids.includes("soilhealth_portal"));
  assert.ok(ids.includes("agriwelfare_portal"));
  assert.ok(ids.includes("assam_agriculture"));
  assert.ok(ids.includes("agmarknet_portal"));
  assert.ok(ids.includes("farmech_portal"));
  assert.ok(ids.includes("protean_pan_track"));
  assert.ok(ids.includes("utiitsl_pan_track"));
  assert.ok(ids.includes("nha_beneficiary"));
  assert.ok(ids.includes("assam_fcsca"));
  assert.ok(ids.includes("nfsa_portal"));
  assert.ok(ids.includes("crs_india"));
  assert.ok(ids.includes("assam_edistrict"));

  const urls = OFFICIAL_PORTALS_REGISTRY.map((p) => p.url);
  assert.equal(new Set(urls).size, urls.length, "Official portal registry must not contain duplicate URLs");
});
