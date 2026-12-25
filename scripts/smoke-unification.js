/**
 * API smoke tests for unification steps 2–4.
 * Usage: node scripts/smoke-unification.js
 * Requires API on http://127.0.0.1:5000 (or PORT).
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const BASE = `http://127.0.0.1:${process.env.PORT || 5000}`;
const ADMIN_EMAIL = process.env.TEST_LOGIN_EMAIL || 'admin@unityauto.com';
const ADMIN_PASSWORD = process.env.TEST_LOGIN_PASSWORD || 'admin12345';

const results = {};

async function json(method, path, { token, body, formData } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${BASE}${path}`, { method, headers, body: payload });
  const cacheControl = res.headers.get('cache-control') || '';
  let data = {};
  const text = await res.text();
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text.slice(0, 200) };
  }
  return { status: res.status, ok: res.ok, data, cacheControl };
}

function uniquePhone() {
  const suffix = String(Date.now()).slice(-9);
  return `9${suffix}`;
}

async function testSellFormToLeads() {
  const phone = uniquePhone();
  const r = await json('POST', '/api/public/sell-lead', {
    body: {
      name: 'Smoke Sell User',
      phone,
      brand: 'Tata',
      year: 2019,
      km: 55000,
      fuel: 'Diesel',
      area: 'Kondhwa',
    },
  });
  results.sellFormToLeads =
    r.status === 201 && r.data.ok === true && Boolean(r.data.leadNumber)
      ? 'PASS'
      : `FAIL (${r.status} ${r.data.message || ''})`;
}

async function testContactFormToLeads() {
  const phone = uniquePhone();
  const r = await json('POST', '/api/public/contact', {
    body: {
      name: 'Smoke Contact User',
      email: `smoke${Date.now()}@example.com`,
      phone,
      message: 'Smoke test contact form to leads integration.',
    },
  });
  const leadSynced = Boolean(r.data.leadNumber);
  results.contactFormToLeads =
    r.status === 201 && r.data.ok === true && leadSynced
      ? 'PASS'
      : `FAIL (${r.status} leadNumber=${r.data.leadNumber || 'missing'})`;
}

async function testCacheInvalidationAndToggle(token) {
  const listBefore = await json('GET', '/api/public/cars?limit=100');
  const noStoreHeader =
    listBefore.cacheControl.includes('no-store') || listBefore.cacheControl.includes('max-age=0');
  if (!noStoreHeader) {
    results.cacheInvalidation = `FAIL (missing Cache-Control no-store: "${listBefore.cacheControl}")`;
    results.showOnWebsiteToggle = 'SKIP (cache test failed)';
    return;
  }

  const adminCars = await json('GET', '/api/cars?limit=200', { token });
  const target = (adminCars.data.cars || []).find((c) => c.id === 'skoda-slavia-2022') ||
    (adminCars.data.cars || [])[0];
  if (!target) {
    results.cacheInvalidation = 'FAIL (no admin cars)';
    results.showOnWebsiteToggle = 'FAIL (no target car)';
    return;
  }

  const slug = target.id;
  const wasVisible = Boolean(target.showOnWebsite);
  const publicHasBefore = (listBefore.data.cars || []).some((c) => c.id === slug);

  const form = new FormData();
  form.append('showOnWebsite', wasVisible ? 'false' : 'true');

  const putRes = await json('PUT', `/api/cars/${encodeURIComponent(slug)}`, {
    token,
    formData: form,
  });

  if (putRes.status !== 200 || !putRes.data.ok) {
    results.showOnWebsiteToggle = `FAIL (PUT ${putRes.status} ${putRes.data.message || ''})`;
    results.cacheInvalidation = 'SKIP (toggle failed)';
    return;
  }

  const newShow = putRes.data.car?.showOnWebsite;
  results.showOnWebsiteToggle =
    newShow === !wasVisible ? 'PASS' : `FAIL (expected ${!wasVisible}, got ${newShow})`;

  const listAfter = await json('GET', '/api/public/cars?limit=100');
  const publicHasAfter = (listAfter.data.cars || []).some((c) => c.id === slug);

  if (wasVisible && publicHasBefore) {
    results.cacheInvalidation = !publicHasAfter ? 'PASS' : 'FAIL (car still on public list)';
  } else if (!wasVisible) {
    results.cacheInvalidation = publicHasAfter ? 'PASS' : 'FAIL (car not on public list after enable)';
  } else {
    results.cacheInvalidation = 'PASS';
  }

  // restore original visibility
  const restore = new FormData();
  restore.append('showOnWebsite', wasVisible ? 'true' : 'false');
  await json('PUT', `/api/cars/${encodeURIComponent(slug)}`, { token, formData: restore });
}

async function testAdminLoginAndFeatures(tokenFromLogin) {
  if (!tokenFromLogin) {
    results.adminLoginAndFeatures = 'FAIL (no token)';
    return;
  }
  const me = await json('GET', '/api/auth/me', { token: tokenFromLogin });
  const leads = await json('GET', '/api/leads?limit=5', { token: tokenFromLogin });
  results.adminLoginAndFeatures =
    me.status === 200 && me.data.ok && leads.status === 200 && leads.data.ok
      ? 'PASS'
      : `FAIL (me=${me.status} leads=${leads.status})`;
}

async function main() {
  try {
    const health = await fetch(`${BASE}/api/health`);
    if (!health.ok) throw new Error('API not reachable');
  } catch (e) {
    console.log(JSON.stringify({ error: `API down at ${BASE}`, message: e.message }, null, 2));
    process.exit(1);
  }

  await testSellFormToLeads();
  await testContactFormToLeads();

  const login = await json('POST', '/api/auth/login', {
    body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  const token = login.data.token;
  results.adminLoginAndFeatures = 'pending';

  if (login.status === 200 && login.data.ok && token) {
    await testAdminLoginAndFeatures(token);
    await testCacheInvalidationAndToggle(token);
  } else {
    results.adminLoginAndFeatures = `FAIL (login ${login.status} ${login.data.message || ''})`;
    results.showOnWebsiteToggle = 'SKIP (login failed)';
    results.cacheInvalidation =
      results.cacheInvalidation ||
      (await (async () => {
        const list = await json('GET', '/api/public/cars?limit=5');
        return list.cacheControl.includes('no-store') || list.cacheControl.includes('max-age=0')
          ? 'PARTIAL (headers only; toggle not tested)'
          : 'FAIL (login + headers)';
      })());
  }

  console.log(JSON.stringify({ base: BASE, results }, null, 2));
  const fails = Object.values(results).filter((v) => String(v).startsWith('FAIL'));
  process.exit(fails.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});