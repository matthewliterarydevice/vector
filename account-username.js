"use strict";

function renameAccountUsername(db, userId, username) {
  const account = db.users[userId];
  if (!account) return { status: "not_found" };

  const previousUsername = String(account.username || "");
  const previousKey = previousUsername.toLowerCase();
  const isTaken = Object.values(db.users).some(user =>
    user.id !== userId &&
    typeof user.username === "string" &&
    user.username.toLowerCase() === username.toLowerCase());
  if (isTaken) return { status: "taken" };

  account.username = username;
  for (const user of Object.values(db.users)) {
    if (!Array.isArray(user.history)) continue;
    for (const match of user.history) {
      const legacyMatch = !match.opponentId && previousKey && [
        match.opponentUsername,
        match.opponent,
      ].some(value => typeof value === "string" && value.toLowerCase() === previousKey);
      if (match.opponentId !== userId && !legacyMatch) continue;

      match.opponent = username;
      match.opponentUsername = username;
    }
  }

  return { status: "updated", user: account };
}

module.exports = { renameAccountUsername };
