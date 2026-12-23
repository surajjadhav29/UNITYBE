/**
 * Vercel serverless entry — export Express app (all routes via rewrites).
 * MongoDB connects on first /api request via ensureDb middleware in app.js.
 */
const app = require('../src/app');

module.exports = app;