import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clearSavedItemsForTests,
  getSavedItems,
  removeSavedItems,
  toggleSavedItem,
} from './savedItemsService';
import {
  resetStorageAdapterForTests,
  setStorageAdapterForTests,
} from './storage';

function createMemoryAdapter() {
  const map = new Map<string, string>();
  return {
    getItem: async (key: string) => map.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: async (key: string) => {
      map.delete(key);
    },
  };
}

describe('savedItemsService', () => {
  beforeEach(async () => {
    setStorageAdapterForTests(createMemoryAdapter());
    await clearSavedItemsForTests();
  });

  afterEach(() => {
    resetStorageAdapterForTests();
  });

  it('seeds default saved items when storage is empty', async () => {
    const items = await getSavedItems();
    expect(items.length).toBeGreaterThan(0);
  });

  it('toggles a digest item on and off', async () => {
    const item = {
      id: 'signal:abc',
      type: 'NEWS',
      title: 'Signal headline',
      subtitle: 'Signal subtitle',
      color: '#2563EB',
      link: 'https://example.com',
    };

    const firstToggle = await toggleSavedItem(item);
    expect(firstToggle).toBe(true);

    const afterSave = await getSavedItems();
    expect(afterSave.some((entry) => entry.id === 'signal:abc')).toBe(true);

    const secondToggle = await toggleSavedItem(item);
    expect(secondToggle).toBe(false);

    const afterRemove = await getSavedItems();
    expect(afterRemove.some((entry) => entry.id === 'signal:abc')).toBe(false);
  });

  it('removes selected items by id', async () => {
    const seeded = await getSavedItems();
    const target = seeded[0];
    expect(target).toBeDefined();

    const next = await removeSavedItems([target.id]);
    expect(next.some((item) => item.id === target.id)).toBe(false);
  });
});
