import redis from "../config/redis.js";

const DEFAULT_SETTINGS = {
  isPrivate: false,
  showOnlineStatus: true,
  allowDmsFrom: "everyone",
  emailVerified: false,
};

const memSettings = new Map();
const memBlocked = new Map();
const memCodes = new Map();

const canUseRedis = () => redis && redis.status === "ready";

export async function getUserSettings(userId) {
  const key = `user:settings:${userId}`;
  if (canUseRedis()) {
    try {
      const raw = await redis.get(key);
      if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      // fallback to memory
    }
  }
  return { ...DEFAULT_SETTINGS, ...(memSettings.get(String(userId)) || {}) };
}

export async function updateUserSettings(userId, patch) {
  const current = await getUserSettings(userId);
  const next = {
    ...current,
    ...(typeof patch.isPrivate === "boolean" ? { isPrivate: patch.isPrivate } : {}),
    ...(typeof patch.showOnlineStatus === "boolean"
      ? { showOnlineStatus: patch.showOnlineStatus }
      : {}),
    ...(patch.allowDmsFrom === "everyone" || patch.allowDmsFrom === "followers"
      ? { allowDmsFrom: patch.allowDmsFrom }
      : {}),
    ...(typeof patch.emailVerified === "boolean"
      ? { emailVerified: patch.emailVerified }
      : {}),
  };

  memSettings.set(String(userId), next);
  if (canUseRedis()) {
    try {
      await redis.set(keyName(userId), JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

function keyName(userId) {
  return `user:settings:${userId}`;
}

export async function getBlockedIds(userId) {
  const key = `user:blocked:${userId}`;
  if (canUseRedis()) {
    try {
      const members = await redis.smembers(key);
      return members.map(Number).filter((n) => Number.isInteger(n) && n > 0);
    } catch {
      // fallback
    }
  }
  return Array.from(memBlocked.get(String(userId)) || []);
}

export async function blockUser(userId, targetId) {
  const uid = String(userId);
  const tid = Number(targetId);
  const set = memBlocked.get(uid) || new Set();
  set.add(tid);
  memBlocked.set(uid, set);

  if (canUseRedis()) {
    try {
      await redis.sadd(`user:blocked:${userId}`, String(tid));
    } catch {
      // ignore
    }
  }
  return getBlockedIds(userId);
}

export async function unblockUser(userId, targetId) {
  const uid = String(userId);
  const tid = Number(targetId);
  const set = memBlocked.get(uid);
  if (set) set.delete(tid);

  if (canUseRedis()) {
    try {
      await redis.srem(`user:blocked:${userId}`, String(tid));
    } catch {
      // ignore
    }
  }
  return getBlockedIds(userId);
}

export async function setTempCode(namespace, identifier, code, ttlSeconds = 900) {
  const key = `auth:code:${namespace}:${identifier}`;
  memCodes.set(key, { code, expiresAt: Date.now() + ttlSeconds * 1000 });
  if (canUseRedis()) {
    try {
      await redis.set(key, code, "EX", ttlSeconds);
    } catch {
      // ignore
    }
  }
}

export async function verifyTempCode(namespace, identifier, code) {
  const key = `auth:code:${namespace}:${identifier}`;
  if (canUseRedis()) {
    try {
      const stored = await redis.get(key);
      if (stored && stored === String(code).trim()) {
        await redis.del(key);
        memCodes.delete(key);
        return true;
      }
    } catch {
      // fallback
    }
  }
  const entry = memCodes.get(key);
  if (!entry) return false;
  if (Date.now() > entry.expiresAt) {
    memCodes.delete(key);
    return false;
  }
  if (entry.code === String(code).trim()) {
    memCodes.delete(key);
    return true;
  }
  return false;
}
