import test from "node:test";
import assert from "node:assert/strict";
import {
  canDeleteDocument,
  canManageReminder,
  canManageServiceRecord,
  canViewVehicleCosts,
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
