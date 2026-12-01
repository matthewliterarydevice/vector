"use strict";

const REPORT_REASONS = [
  "harassment",
  "inappropriate-content",
  "cheating",
  "other",
];
const MAX_REPORT_DETAILS_LENGTH = 500;
const CLOSED_REPORT_RETENTION_MS = 180 * 24 * 60 * 60 * 1000;

function sanitizeReportDetails(value) {
  if (typeof value !== "string") return "";
  return value.replace(/\p{Cc}/gu, " ").replace(/\s+/g, " ").trim()
    .slice(0, MAX_REPORT_DETAILS_LENGTH);
}

function hasBlockedUser(user, targetId) {
  return Array.isArray(user?.blockedUserIds) && user.blockedUserIds.includes(targetId);
}

function usersBlockEachOther(first, second) {
  return Boolean(first?.id && second?.id &&
    (hasBlockedUser(first, second.id) || hasBlockedUser(second, first.id)));
}

function setBlockedUser(user, targetId, blocked) {
  user.blockedUserIds = Array.isArray(user.blockedUserIds)
    ? [...new Set(user.blockedUserIds.filter(id => typeof id === "string"))]
    : [];
  const currentlyBlocked = user.blockedUserIds.includes(targetId);
  if (blocked && !currentlyBlocked) user.blockedUserIds.push(targetId);
  if (!blocked && currentlyBlocked) {
    user.blockedUserIds = user.blockedUserIds.filter(id => id !== targetId);
  }
  return blocked ? !currentlyBlocked : currentlyBlocked;
}

function pruneClosedReports(db, now = Date.now()) {
  if (!Array.isArray(db.reports)) {
    db.reports = [];
    return true;
  }
  const retained = db.reports.filter(report => {
    if (!["resolved", "dismissed"].includes(report.status)) return true;
    const closedAt = Date.parse(report.closedAt || "");
    return !Number.isFinite(closedAt) || now - closedAt < CLOSED_REPORT_RETENTION_MS;
  });
  const changed = retained.length !== db.reports.length;
  if (changed) db.reports = retained;
  return changed;
}

module.exports = {
  MAX_REPORT_DETAILS_LENGTH,
  REPORT_REASONS,
  hasBlockedUser,
  pruneClosedReports,
  sanitizeReportDetails,
  setBlockedUser,
  usersBlockEachOther,
};
