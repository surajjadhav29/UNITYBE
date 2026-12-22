/**
 * One-off login check — starts app on ephemeral port, POST /api/auth/login, exits.
 */
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');

const email = process.env.TEST_LOGIN_EMAIL || 'admin@unityauto.com';
const password = process.env.TEST_LOGIN_PASSWORD || 'admin12345';

async function main() {
  await connectDB();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const body = await res.json();
    console.log(JSON.stringify({ status: res.status, ok: body.ok, hasToken: Boolean(body.token) }));
  } finally {
    await new Promise((r) => server.close(r));
    await disconnectDB();
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});