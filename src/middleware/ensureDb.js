const { connectDB } = require('../config/db');

/** Reuse one in-flight / established connection across serverless invocations. */
let connectionPromise = null;

async function ensureDb(_req, _res, next) {
  try {
    if (!connectionPromise) {
      connectionPromise = connectDB();
    }
    await connectionPromise;
    next();
  } catch (err) {
    connectionPromise = null;
    next(err);
  }
}

module.exports = { ensureDb };