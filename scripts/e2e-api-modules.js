/**
 * End-to-end API module check — all major routes.
 * Usage: node scripts/e2e-api-modules.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const BASE = `http://127.0.0.1:${process.env.PORT || 5000}`;
const EMAIL = process.env.TEST_LOGIN_EMAIL || 'admin@unityauto.com';
const PASS = process.env.TEST_LOGIN_PASSWORD || 'admin12345';

const report = {};

async function req(method, path, { token, body, form } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  try {
    const res = await fetch(`${BASE}${path}`, { method, headers, body: payload });
    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { _nonJson: true };
    }
    return { status: res.status, ok: res.ok, data };
  } catch (e) {
    return { status: 0, ok: false, error: e.message };
  }
}

function pass(name, detail = '') {
  report[name] = detail ? `PASS (${detail})` : 'PASS';
}

function fail(name, detail) {
  report[name] = `FAIL (${detail})`;
}

function skip(name, reason) {
  report[name] = `SKIP (${reason})`;
}

async function main() {
  const h = await req('GET', '/api/health');
  if (!h.ok) {
    console.log(JSON.stringify({ error: 'API unreachable', base: BASE, health: h }, null, 2));
    process.exit(1);
  }
  pass('health');

  const login = await req('POST', '/api/auth/login', { body: { email: EMAIL, password: PASS } });
  if (!login.ok || !login.data.token) {
    fail('auth_login', login.data.message || login.error || login.status);
    console.log(JSON.stringify({ report }, null, 2));
    process.exit(1);
  }
  pass('auth_login');
  const token = login.data.token;

  const me = await req('GET', '/api/auth/me', { token });
  me.ok && me.data.ok ? pass('auth_me') : fail('auth_me', me.status);

  const users = await req('GET', '/api/users', { token });
  users.ok ? pass('users_list', users.data.users?.length) : fail('users_list', users.status);

  const roles = await req('GET', '/api/roles', { token });
  roles.ok ? pass('roles_list', roles.data.roles?.length) : fail('roles_list', roles.status);

  const cars = await req('GET', '/api/cars?limit=20', { token });
  cars.ok ? pass('cars_list', cars.data.cars?.length) : fail('cars_list', cars.status);

  const carId = cars.data.cars?.[0]?.id;
  if (carId) {
    const carOne = await req('GET', `/api/cars/${encodeURIComponent(carId)}`, { token });
    carOne.ok ? pass('cars_get_by_slug_or_id') : fail('cars_get_by_slug_or_id', carOne.status);
  } else skip('cars_get_by_slug_or_id', 'no cars');

  const leads = await req('GET', '/api/leads?limit=10', { token });
  leads.ok ? pass('leads_list', leads.data.leads?.length) : fail('leads_list', leads.status);

  const leadMeta = await req('GET', '/api/leads/meta', { token });
  leadMeta.ok ? pass('leads_meta') : fail('leads_meta', leadMeta.status);

  const contacts = await req('GET', '/api/contact-submissions?limit=10', { token });
  contacts.ok
    ? pass('contact_submissions_list', contacts.data.submissions?.length)
    : fail('contact_submissions_list', contacts.data.message || contacts.status);

  const pubCars = await req('GET', '/api/public/cars?limit=10');
  pubCars.ok ? pass('public_cars_list', pubCars.data.cars?.length) : fail('public_cars_list', pubCars.status);

  if (pubCars.data.cars?.[0]?.id) {
    const slug = pubCars.data.cars[0].id;
    const pubOne = await req('GET', `/api/public/cars/${encodeURIComponent(slug)}`);
    pubOne.ok ? pass('public_car_detail') : fail('public_car_detail', pubOne.status);
  }

  const sell = await req('POST', '/api/public/sell-lead', {
    body: {
      name: 'E2E Sell',
      phone: `9${String(Date.now()).slice(-9)}`,
      brand: 'Honda',
      year: 2020,
      km: 40000,
      fuel: 'Petrol',
      area: 'Pune',
    },
  });
  sell.ok && sell.data.leadNumber ? pass('public_sell_lead') : fail('public_sell_lead', sell.status);

  const contact = await req('POST', '/api/public/contact', {
    body: {
      name: 'E2E Contact',
      email: `e2e${Date.now()}@test.com`,
      phone: `9${String(Date.now() + 1).slice(-9)}`,
      message: 'E2E contact form integration test.',
    },
  });
  contact.ok && contact.data.leadNumber
    ? pass('public_contact_lead')
    : fail('public_contact_lead', contact.status);

  if (carId) {
    const cur = cars.data.cars.find((c) => c.id === carId);
    const form = new FormData();
    form.append('showOnWebsite', cur.showOnWebsite ? 'false' : 'true');
    const put = await req('PUT', `/api/cars/${encodeURIComponent(carId)}`, { token, form });
    put.ok ? pass('cars_put_showOnWebsite') : fail('cars_put_showOnWebsite', put.data.message || put.status);
    const restore = new FormData();
    restore.append('showOnWebsite', cur.showOnWebsite ? 'true' : 'false');
    await req('PUT', `/api/cars/${encodeURIComponent(carId)}`, { token, form: restore });
  }

  // Not implemented on backend (day two)
  skip('appointments_api', 'local CRM only');
  skip('bookings_api', 'local CRM only');
  skip('settings_api', 'local CRM only');
  skip('audit_logs_api', 'local CRM only');

  const fails = Object.entries(report).filter(([, v]) => String(v).startsWith('FAIL'));
  console.log(
    JSON.stringify(
      {
        base: BASE,
        summary: { pass: Object.values(report).filter((v) => v.startsWith('PASS')).length, fail: fails.length },
        report,
      },
      null,
      2,
    ),
  );
  process.exit(fails.length ? 1 : 0);
}

main();