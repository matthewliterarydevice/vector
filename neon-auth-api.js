"use strict";

const NEON_API_BASE_URL = "https://console.neon.tech/api/v2";

class NeonAuthApiError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = "NeonAuthApiError";
    this.statusCode = statusCode;
  }
}

async function deleteNeonAuthUser(userId, {
  apiKey = process.env.NEON_API_KEY,
  projectId = process.env.NEON_PROJECT_ID,
  branchId = process.env.NEON_BRANCH_ID,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (!apiKey || !projectId || !branchId) {
    throw new NeonAuthApiError(
      "Account deletion is not configured on the server. Please contact support.",
      503,
    );
  }

  let response;
  try {
    const userPath = [
      "projects",
      encodeURIComponent(projectId),
      "branches",
      encodeURIComponent(branchId),
      "auth",
      "users",
      encodeURIComponent(userId),
    ].join("/");
    response = await fetchImpl(`${NEON_API_BASE_URL}/${userPath}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${apiKey}` },
    });
  } catch {
    throw new NeonAuthApiError(
      "Could not reach Neon Auth to delete this account. Please try again shortly.",
      502,
    );
  }

  if (!response.ok) {
    throw new NeonAuthApiError(
      `Neon Auth could not delete this account (HTTP ${response.status}).`,
      502,
    );
  }
}

module.exports = { deleteNeonAuthUser, NeonAuthApiError };
