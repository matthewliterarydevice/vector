export function hasLinkedGoogleAccount(accounts) {
  return Array.isArray(accounts) && accounts.some(account => account?.providerId === "google");
}
