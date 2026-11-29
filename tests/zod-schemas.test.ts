import { describe, expect, it } from 'vitest';
import {
  businessSchema,
  leadSchema,
  loginSchema,
  messageSchema,
  signupSchema,
} from '../src/lib/validation';

const structuredHours = {
  version: 1,
  timezone: 'Asia/Kolkata',
  status: 'configured',
  days: {
    mon: { open: true, start: '10:00', end: '20:00' },
    tue: { open: false },
    wed: { open: false },
    thu: { open: false },
    fri: { open: false },
    sat: { open: false },
    sun: { open: false },
  },
};

describe('shared zod schemas survive dependency upgrades', () => {
  it('accepts a valid signup and rejects weak passwords and bad emails', () => {
    expect(
      signupSchema.safeParse({
        name: 'Owner',
        email: 'owner@example.com',
        password: 'password123',
      }).success,
    ).toBe(true);
    expect(
      signupSchema.safeParse({
        name: 'Owner',
        email: 'not-an-email',
        password: 'short',
      }).success,
    ).toBe(false);
  });

  it('accepts a valid login and rejects a missing password', () => {
    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'a@b.com' }).success).toBe(false);
  });

  it('applies lead defaults and rejects an overlong body', () => {
    const parsed = leadSchema.parse({ name: 'Lead', email: '' });
    expect(parsed.phone).toBe('');
    expect(parsed.source).toBe('website');
    expect(parsed.service).toBe('');
    expect(parsed.message).toBe('');
    expect(leadSchema.safeParse({ name: 'Lead', message: 'x'.repeat(4001) }).success).toBe(false);
  });

  it('validates message bodies', () => {
    expect(messageSchema.safeParse({ body: 'hello' }).success).toBe(true);
    expect(messageSchema.safeParse({ body: '' }).success).toBe(false);
  });

  it('accepts structured hours inside the business update schema', () => {
    expect(businessSchema.safeParse({ name: 'Salon', hours: structuredHours }).success).toBe(true);
  });

  it('rejects invalid structured hours inside the business update schema', () => {
    const invalid = {
      ...structuredHours,
      days: { ...structuredHours.days, mon: { open: true, start: '20:00', end: '10:00' } },
    };
    expect(businessSchema.safeParse({ hours: invalid }).success).toBe(false);
  });

  it('accepts arbitrary settings records', () => {
    expect(
      businessSchema.safeParse({ settings: { emailFollowups: false, nested: { a: 1 } } }).success,
    ).toBe(true);
  });
});
