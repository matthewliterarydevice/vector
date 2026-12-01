const USERNAME_PATTERN = /^[A-Za-z0-9_-]{3,16}$/;

function normalizeUsername(value) {
  const username = String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9_-]+/g, "_")
    .replace(/^[_-]+|[_-]+$/g, "")
    .slice(0, 16)
    .replace(/[_-]+$/g, "");
  return USERNAME_PATTERN.test(username) ? username : "";
}

function identitySuffix(user) {
  const identity = String(user?.id || user?.email || "");
  let hash = 2166136261;
  for (let index = 0; index < identity.length; index += 1) {
    hash = Math.imul(hash ^ identity.charCodeAt(index), 16777619);
  }
  return (hash >>> 0).toString(36).slice(-6).padStart(6, "0");
}

export function defaultAuthProfileUsernames(user) {
  const emailName = String(user?.email || "").split("@", 1)[0];
  const base = normalizeUsername(user?.name) || normalizeUsername(emailName) || "Player";
  const suffix = identitySuffix(user);
  const disambiguated = `${base.slice(0, 16 - suffix.length - 1)}_${suffix}`;
  return [...new Set([base, disambiguated])];
}
