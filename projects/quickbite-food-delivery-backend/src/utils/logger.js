/**
 * Logger utility for QuickBite
 * Protects against accidental logging of sensitive credentials.
 */

const SENSITIVE_KEYS = ['password', 'passwordHash', 'token', 'jwtSecret', 'privateKey', 'FIREBASE_PRIVATE_KEY'];

const sanitize = (data) => {
  if (typeof data !== 'object' || data === null) return data;
  if (Array.isArray(data)) return data.map(sanitize);

  const cleaned = {};
  for (const [key, value] of Object.entries(data)) {
    if (SENSITIVE_KEYS.some(k => key.toLowerCase().includes(k.toLowerCase()))) {
      cleaned[key] = '[REDACTED]';
    } else if (typeof value === 'object') {
      cleaned[key] = sanitize(value);
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
};

const logger = {
  info: (message, meta) => {
    if (meta) {
      console.log(`[INFO] ${new Date().toISOString()} - ${message}`, sanitize(meta));
    } else {
      console.log(`[INFO] ${new Date().toISOString()} - ${message}`);
    }
  },
  warn: (message, meta) => {
    if (meta) {
      console.warn(`[WARN] ${new Date().toISOString()} - ${message}`, sanitize(meta));
    } else {
      console.warn(`[WARN] ${new Date().toISOString()} - ${message}`);
    }
  },
  error: (message, error) => {
    if (error && error.stack) {
      console.error(`[ERROR] ${new Date().toISOString()} - ${message}\n${error.stack}`);
    } else if (error) {
      console.error(`[ERROR] ${new Date().toISOString()} - ${message}`, sanitize(error));
    } else {
      console.error(`[ERROR] ${new Date().toISOString()} - ${message}`);
    }
  },
  debug: (message, meta) => {
    if (process.env.NODE_ENV !== 'production') {
      if (meta) {
        console.debug(`[DEBUG] ${new Date().toISOString()} - ${message}`, sanitize(meta));
      } else {
        console.debug(`[DEBUG] ${new Date().toISOString()} - ${message}`);
      }
    }
  }
};

module.exports = logger;
