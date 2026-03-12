import { describe, expect, it } from 'vitest';
import { getUserInitials } from './profile';

describe('getUserInitials', () => {
  it('uses first and last initials for multi-word names', () => {
    expect(getUserInitials('Filip Ozbolt')).toBe('FO');
  });

  it('uses two characters for single-word names', () => {
    expect(getUserInitials('Briefly')).toBe('BR');
  });

  it('falls back to the email local part when name is missing', () => {
    expect(getUserInitials('', 'filip@example.com')).toBe('FI');
  });

  it('returns a stable fallback when both name and email are missing', () => {
    expect(getUserInitials()).toBe('BR');
  });
});
