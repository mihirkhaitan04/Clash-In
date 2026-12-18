const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');

const envCandidates = [
  path.join(__dirname, '..', '.env'),
  path.join(__dirname, '..', '.env.local'),
  path.join(__dirname, '..', '..', '.env'),
  path.join(__dirname, '..', '..', '.env.local'),
];

for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

/**
 * @typedef {Object} ServerConfig
 * @property {number} port
 * @property {string} crApiKey
 * @property {string} crApiBaseUrl
 * @property {string} databaseUrl
 * @property {string} adminKey
 * @property {string} proxyAccessKey
 * @property {string} corsOrigin
 * @property {number} cacheTtlMs
 * @property {boolean} demoMode
 */

/**
 * Trims whitespace and accidental surrounding quotes from pasted env values.
 * @param {string | undefined} raw
 * @returns {string}
 */
function cleanEnvValue(raw) {
  return (raw || '').trim().replace(/^['"]|['"]$/g, '');
}

/**
 * Reads and normalizes server environment variables with safe defaults.
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {ServerConfig}
 */
function loadConfig(env = process.env) {
  const parsedPort = Number(env.PORT || 3001);
  const parsedCacheSeconds = Number(env.CACHE_TTL_SECONDS || 20);
  const crApiKey = cleanEnvValue(env.CR_API_KEY);

  return {
    port: Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 3001,
    crApiKey,
    crApiBaseUrl: (cleanEnvValue(env.CR_API_BASE_URL) || 'https://api.clashroyale.com/v1').replace(
      /\/+$/,
      '',
    ),
    databaseUrl: cleanEnvValue(env.DATABASE_URL),
    adminKey: cleanEnvValue(env.ADMIN_KEY),
    proxyAccessKey: cleanEnvValue(env.PROXY_ACCESS_KEY),
    corsOrigin: cleanEnvValue(env.CORS_ORIGIN) || '*',
    cacheTtlMs:
      Number.isFinite(parsedCacheSeconds) && parsedCacheSeconds >= 0
        ? parsedCacheSeconds * 1000
        : 20000,
    demoMode: env.DEMO_MODE === 'true' || (!crApiKey && env.DEMO_MODE !== 'false'),
  };
}

module.exports = { loadConfig };
