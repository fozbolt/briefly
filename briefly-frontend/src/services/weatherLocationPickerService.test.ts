import { describe, expect, it } from 'vitest';
import {
  buildAvailableLocationOptions,
  canAddLocation,
  isLocationSelected,
  sanitizeLocationInput,
} from './weatherLocationPickerService';

describe('weatherLocationPickerService', () => {
  it('sanitizes free-form location input', () => {
    expect(sanitizeLocationInput('  new   york ')).toBe('New York');
    expect(sanitizeLocationInput('san-francisco')).toBe('San-Francisco');
    expect(sanitizeLocationInput('')).toBe('');
  });

  it('detects selected locations case-insensitively', () => {
    const selected = ['Ljubljana', 'London'];
    expect(isLocationSelected(selected, 'london')).toBe(true);
    expect(isLocationSelected(selected, 'Paris')).toBe(false);
  });

  it('allows adding only non-empty, unique locations within max limit', () => {
    const selected = ['Ljubljana', 'London'];
    expect(canAddLocation(selected, 'Tokyo')).toBe(true);
    expect(canAddLocation(selected, 'london')).toBe(false);
    expect(canAddLocation(selected, '   ')).toBe(false);
    expect(canAddLocation(['A', 'B', 'C', 'D', 'E'], 'Tokyo')).toBe(false);
  });

  it('builds available options from pool and query while excluding selected', () => {
    const pool = ['Ljubljana', 'London', 'New York', 'Tokyo'];
    expect(buildAvailableLocationOptions(pool, ['London'], '')).toEqual([
      'Ljubljana',
      'New York',
      'Tokyo',
    ]);
    expect(buildAvailableLocationOptions(pool, [], 'yo')).toEqual(['New York', 'Tokyo']);
  });
});
