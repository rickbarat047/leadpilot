// PostgreSQL runtime verification for the booking service.
// Refuses non-local database URLs and non-local QA targets. Never contacts production.
import fs from 'node:fs';
import pg from 'pg';

const base = (process.env.QA_BASE || '').replace(/\/+$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1):3100$/.test(base)) {
  console.error('REFUSED: QA_BASE must be http://localhost:3100 or http://127.0.0.1:3100');
  process.exit(2);
}

const url = process.env.DATABASE_URL || '';
if (!/^postgres(ql)?:\/\//.test(url)) {
  console.error('DATABASE_URL must point to a disposable local PostgreSQL database');
  process.exit(2);
}
let host = '';
try { host = new URL(url).hostname; } catch { host = ''; }
if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
  console.error('REFUSED: DATABASE_URL must point to a local disposable PostgreSQL database');
  process.exit(2);
}

function check(name, condition, detail = '') {
  if (!condition) {
    console.error(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
    process.exitCode = 1;
    throw new Error(name);
  }
  console.log(`PASS ${name}`);
}

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  // 1. Database initialization from the checked-in PostgreSQL schema.
  const schema = fs.readFileSync(new URL('../db/schema.postgres.sql', import.meta.url), 'utf8');
  await client.query(schema);
  const tables = await client.query(
    `SELECT COUNT(*)::int AS n FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'`,
  );
  check('postgres schema initialized', tables.rows[0].n >= 18, JSON.stringify(tables.rows[0]));

  // Fault injection: force an INSERT failure inside the real booking transaction.
  await client.query(`
    CREATE OR REPLACE FUNCTION qa_fail_booking() RETURNS trigger AS $$
    BEGIN
      IF NEW.customer_name = 'QA PG ROLLBACK' THEN
        RAISE EXCEPTION 'forced booking failure';
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql
  `);
  await client.query('DROP TRIGGER IF EXISTS qa_booking_failure ON appointments');
  await client.query(
    'CREATE TRIGGER qa_booking_failure BEFORE INSERT ON appointments FOR EACH ROW EXECUTE FUNCTION qa_fail_booking()',
  );
} finally {
  await client.end();
}

async function req(path, { method = 'GET', body, auth = true } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(auth && cookie ? { cookie } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  return { status: res.status, data };
}

let cookie = '';
const seed = await req('/api/demo/seed', { method: 'POST', auth: false });
check('local demo seeded for postgres', seed.status === 200 && seed.data?.businessId, JSON.stringify(seed));
const login = await req('/api/auth/login', {
  method: 'POST',
  auth: false,
  body: { email: seed.data.login.email, password: seed.data.login.password },
});
check('demo login for postgres', login.status === 200 && cookie.startsWith('lp_session='), JSON.stringify(login));

const lead = await req('/api/leads', {
  method: 'POST',
  body: { name: 'QA PG Rollback', email: 'qa-pg-rollback@example.invalid', service: 'Demo Service', source: 'manual' },
});
check('rollback test lead created', lead.status === 201 && lead.data?.id, JSON.stringify(lead));
const before = await req(`/api/leads`);
const leadBefore = (before.data?.leads || []).find((l) => l.id === lead.data.id);

const forced = await req('/api/appointments', {
  method: 'POST',
  body: {
    customer_name: 'QA PG ROLLBACK',
    lead_id: lead.data.id,
    service: 'Demo Service',
    starts_at: new Date(Date.now() + 7 * 86400000).toISOString(),
  },
});
check('forced booking failure returns error', forced.status >= 500, JSON.stringify(forced));
const after = await req('/api/appointments');
check(
  'failed booking left no appointment row',
  !(after.data?.appointments || []).some((a) => a.lead_id === lead.data.id),
  JSON.stringify(after).slice(0, 500),
);
const leadsAfter = await req('/api/leads');
const leadAfter = (leadsAfter.data?.leads || []).find((l) => l.id === lead.data.id);
check('failed booking rolled back lead mutation', leadAfter?.status === leadBefore?.status, `${leadBefore?.status} -> ${leadAfter?.status}`);

// Remove fault injection before the full booking QA run.
const cleanup = new pg.Client({ connectionString: url });
await cleanup.connect();
try {
  await cleanup.query('DROP TRIGGER IF EXISTS qa_booking_failure ON appointments');
  await cleanup.query('DROP FUNCTION IF EXISTS qa_fail_booking()');
} finally {
  await cleanup.end();
}

// 2-12. Full booking flow, concurrency, replay, durations, PATCH guards and
// conversation classification, executed through the real HTTP API on PostgreSQL.
await import('./booking-e2e.mjs');

if (!process.exitCode) console.log('POSTGRES BOOKING QA PASSED');
