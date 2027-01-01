import test from "node:test";
import assert from "node:assert/strict";
import {
  canDeleteDocument,
  canManageReminder,
  canManageServiceRecord,
  canViewVehicleCosts,
  hasCurrentSessionVersion,
  serviceLineAuthorWhere
} from "../lib/access-policy.ts";

test("owners can manage any service record; mechanics only their own", () => {
  assert.equal(canManageServiceRecord("OWNER", "owner-1", "mechanic-2"), true);
  assert.equal(canManageServiceRecord("MECHANIC", "mechanic-1", "mechanic-1"), true);
  assert.equal(canManageServiceRecord("MECHANIC", "mechanic-1", "mechanic-2"), false);
});

test("only owners can manage reminder schedules", () => {
  assert.equal(canManageReminder("OWNER"), true);
  assert.equal(canManageReminder("MECHANIC"), false);
});

test("document deletion is limited to owners and the uploader", () => {
  assert.equal(canDeleteDocument("OWNER", "owner-1", "mechanic-2"), true);
  assert.equal(canDeleteDocument("MECHANIC", "mechanic-1", "mechanic-1"), true);
  assert.equal(canDeleteDocument("MECHANIC", "mechanic-1", "mechanic-2"), false);
});

test("vehicle-wide costs are owner-only", () => {
  assert.equal(canViewVehicleCosts("OWNER"), true);
  assert.equal(canViewVehicleCosts("MECHANIC"), false);
});

test("mechanic service-line query excludes other mechanics' itemized prices", () => {
  assert.deepEqual(serviceLineAuthorWhere("OWNER", "owner-1"), {});
  assert.deepEqual(serviceLineAuthorWhere("MECHANIC", "mechanic-1"), {
    serviceRecord: { authorId: "mechanic-1" }
  });
});

test("session versions reject legacy and revoked JWT sessions", () => {
  assert.equal(hasCurrentSessionVersion(0, 0), true);
  assert.equal(hasCurrentSessionVersion(3, 3), true);
  assert.equal(hasCurrentSessionVersion(2, 3), false);
  assert.equal(hasCurrentSessionVersion(undefined, 0), false);
  assert.equal(hasCurrentSessionVersion("0", 0), false);
});
