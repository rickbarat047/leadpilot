// Real PostgreSQL runtime check for booking notification claim deduplication.
// Guarded so the normal local unit suite never needs a database.
import { describe, expect, it } from 'vitest';
import pg from 'pg';
import { notifyBookingPartiesForBooking } from '../src/lib/booking-notifications';

const url = process.env.DATABASE_URL || '';
const enabled = process.env.QA_POSTGRES_TESTS === '1' && /^postgres(ql)?:\/\//.test(url);

describe.skipIf(!enabled)('postgres booking notification claims', () => {
  it('claims each channel exactly once for the same appointment', async () => {
    const appointmentId = `apt_notif_${Date.now()}`;
    const businessId = `biz_notif_${Date.now()}`;
    const input = {
      businessId,
      appointmentId,
      customerEmail: null,
      settingsJson: '{}',
      confirmation: 'confirmed',
      ownerBody: 'new booking',
    };

    await notifyBookingPartiesForBooking(input);
    await notifyBookingPartiesForBooking(input);

    const client = new pg.Client({ connectionString: url });
    await client.connect();
    try {
      const { rows } = await client.query(
        'SELECT id FROM automation_runs WHERE id = ANY($1::text[]) ORDER BY id',
        [[`notif_${appointmentId}_customer`, `notif_${appointmentId}_owner`]],
      );
      expect(rows.map((r) => r.id).sort()).toEqual([
        `notif_${appointmentId}_customer`,
        `notif_${appointmentId}_owner`,
      ]);
      await client.query('DELETE FROM automation_runs WHERE id = ANY($1::text[])', [
        [`notif_${appointmentId}_customer`, `notif_${appointmentId}_owner`],
      ]);
    } finally {
      await client.end();
    }
  });
});
