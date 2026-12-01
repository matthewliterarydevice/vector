"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { deleteNeonAuthUser, NeonAuthApiError } = require("../neon-auth-api");

test("deletes the authenticated user through the branch-scoped Neon API", async () => {
  let request;
  await deleteNeonAuthUser("auth-user-1", {
    apiKey: "server-only-key",
    projectId: "project-id",
    branchId: "branch-id",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, status: 204 };
    },
  });

  assert.equal(
    request.url,
    "https://console.neon.tech/api/v2/projects/project-id/branches/branch-id/auth/users/auth-user-1",
  );
  assert.equal(request.options.method, "DELETE");
  assert.equal(request.options.headers.Authorization, "Bearer server-only-key");
});

test("reports missing server credentials without making a request", async () => {
  await assert.rejects(
    deleteNeonAuthUser("auth-user", {
      apiKey: "",
      projectId: "project-id",
      branchId: "branch-id",
      fetchImpl: () => assert.fail("fetch must not run"),
    }),
    error => error instanceof NeonAuthApiError && error.statusCode === 503,
  );
});

test("surfaces Neon API failures instead of treating them as successful deletions", async () => {
  await assert.rejects(
    deleteNeonAuthUser("auth-user", {
      apiKey: "server-only-key",
      projectId: "project-id",
      branchId: "branch-id",
      fetchImpl: async () => ({ ok: false, status: 404 }),
    }),
    error => error instanceof NeonAuthApiError && error.statusCode === 502 && /HTTP 404/.test(error.message),
  );
});
