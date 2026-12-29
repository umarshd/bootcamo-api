const { createClient } = require("redis");

require("dotenv").config({ quiet: true });

// Berapa lama startup menunggu Redis sebelum lanjut tanpa cache.
const REDIS_CONNECT_TIMEOUT_MS = Number(process.env.REDIS_CONNECT_TIMEOUT_MS) || 5000;

// Format URL: redis://[:password@]host:port[/db]
const redisClient = createClient({
  url: process.env.REDIS_URL || "redis://localhost:6379",
});

// Client terus mencoba reconnect di background. Supaya log tidak banjir,
// error hanya dicetak sekali setiap kali koneksi putus.
let errorLogged = false;

redisClient.on("error", (error) => {
  if (errorLogged) return;
  errorLogged = true;
  // Error koneksi (mis. ECONNREFUSED) kadang message-nya kosong, jadi pakai code.
  const detail = error.message || error.code || error.name;
  console.error(`Redis error: ${detail} (retrying in background)`);
});

redisClient.on("ready", () => {
  if (errorLogged) console.log("Redis reconnected.");
  errorLogged = false;
});

// Redis bersifat opsional (lihat utils/cache.js): kalau tidak tersambung dalam
// batas waktu, server tetap jalan tanpa cache dan client terus reconnect.
const connectRedis = async () => {
  if (redisClient.isOpen) return redisClient;

  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(false), REDIS_CONNECT_TIMEOUT_MS);
  });
  const connected = redisClient.connect().then(
    () => true,
    (error) => {
      console.error("Redis connect failed:", error.message || error.code);
      return false;
    },
  );

  const ok = await Promise.race([connected, timeout]);
  clearTimeout(timer);

  if (ok) {
    console.log("Redis connection has been established successfully.");
  } else {
    console.warn(
      `Redis not available after ${REDIS_CONNECT_TIMEOUT_MS}ms, running without cache.`,
    );
  }
  return redisClient;
};

module.exports = { redisClient, connectRedis };
