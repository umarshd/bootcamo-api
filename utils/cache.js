const { redisClient } = require("../config/redis");

// Helper cache. Semua fungsi "aman": kalau Redis mati/error,
// aplikasi tetap jalan dan langsung ambil data dari DB.

const getCache = async (key) => {
  if (!redisClient.isReady) return null;
  try {
    const value = await redisClient.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error("Redis get error:", error.message);
    return null;
  }
};

const setCache = async (key, value, ttlSeconds = 60) => {
  if (!redisClient.isReady) return;
  try {
    await redisClient.set(key, JSON.stringify(value), { EX: ttlSeconds });
  } catch (error) {
    console.error("Redis set error:", error.message);
  }
};

// Hapus semua key yang cocok dengan pattern, mis. "classes:*".
// Pakai SCAN (bukan KEYS) supaya tidak memblokir Redis.
const deleteCacheByPattern = async (pattern) => {
  if (!redisClient.isReady) return;
  try {
    for await (const keys of redisClient.scanIterator({ MATCH: pattern, COUNT: 100 })) {
      if (keys.length) await redisClient.del(keys);
    }
  } catch (error) {
    console.error("Redis delete error:", error.message);
  }
};

module.exports = { getCache, setCache, deleteCacheByPattern };
