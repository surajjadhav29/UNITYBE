const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const envPath = path.join(__dirname, '..', '..', '.env');
dotenv.config({ path: envPath });

function portFromEnvFile() {
  try {
    const raw = fs.readFileSync(envPath, 'utf8');
    const line = raw.split(/\r?\n/).find((l) => {
      const t = l.trim();
      return t && !t.startsWith('#') && /^PORT\s*=/.test(t);
    });
    if (!line) return undefined;
    const value = Number(line.split('=')[1]?.trim());
    return Number.isFinite(value) && value > 0 ? value : undefined;
  } catch {
    return undefined;
  }
}

function requireEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

module.exports = {
  mongodbUri: () => requireEnv('MONGODB_URI'),
  jwtSecret: () => requireEnv('JWT_SECRET'),
  port: portFromEnvFile() ?? (Number(process.env.PORT) || 5000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
};