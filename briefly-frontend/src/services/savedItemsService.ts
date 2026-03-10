import { mockSavedItems } from '../data/mockData';
import { storageGetItem, storageRemoveItem, storageSetItem } from './storage';

const SAVED_ITEMS_KEY = 'briefly.saved.items.v1';

export interface SavedDigestItem {
  id: string;
  type: string;
  title: string;
  readTime?: string;
  savedAt?: string;
  image?: string;
  color: string;
  author?: string;
  subtitle?: string;
  tags?: string[];
  link?: string;
}

function toSavedAtLabel(now: Date): string {
  return `Saved ${now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;
}

function normalizeItems(raw: unknown): SavedDigestItem[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .map((item): SavedDigestItem | null => {
      if (!item || typeof item !== 'object') {
        return null;
      }
      const candidate = item as Partial<SavedDigestItem>;
      if (
        typeof candidate.id !== 'string' ||
        typeof candidate.type !== 'string' ||
        typeof candidate.title !== 'string' ||
        typeof candidate.color !== 'string'
      ) {
        return null;
      }
      return {
        id: candidate.id,
        type: candidate.type,
        title: candidate.title,
        readTime: candidate.readTime,
        savedAt: candidate.savedAt,
        image: candidate.image,
        color: candidate.color,
        author: candidate.author,
        subtitle: candidate.subtitle,
        tags: Array.isArray(candidate.tags)
          ? candidate.tags.filter((tag): tag is string => typeof tag === 'string')
          : undefined,
        link: candidate.link,
      };
    })
    .filter((item): item is SavedDigestItem => Boolean(item));
}

async function readSavedItems(): Promise<SavedDigestItem[]> {
  const raw = await storageGetItem(SAVED_ITEMS_KEY);
  if (!raw) {
    const seeded = mockSavedItems.map((item) => ({ ...item })) as SavedDigestItem[];
    await storageSetItem(SAVED_ITEMS_KEY, JSON.stringify(seeded));
    return seeded;
  }

  try {
    return normalizeItems(JSON.parse(raw));
  } catch {
    return [];
  }
}

async function writeSavedItems(items: SavedDigestItem[]): Promise<void> {
  await storageSetItem(SAVED_ITEMS_KEY, JSON.stringify(items));
}

export async function getSavedItems(): Promise<SavedDigestItem[]> {
  return readSavedItems();
}

export async function isSavedItem(id: string): Promise<boolean> {
  const items = await readSavedItems();
  return items.some((item) => item.id === id);
}

export async function saveItem(item: SavedDigestItem): Promise<SavedDigestItem[]> {
  const items = await readSavedItems();
  const exists = items.some((candidate) => candidate.id === item.id);
  const normalized: SavedDigestItem = {
    ...item,
    savedAt: item.savedAt ?? toSavedAtLabel(new Date()),
  };

  const next = exists
    ? items.map((candidate) => (candidate.id === item.id ? normalized : candidate))
    : [normalized, ...items];
  await writeSavedItems(next);
  return next;
}

export async function removeSavedItems(ids: string[]): Promise<SavedDigestItem[]> {
  if (ids.length === 0) {
    return readSavedItems();
  }
  const idSet = new Set(ids);
  const current = await readSavedItems();
  const next = current.filter((item) => !idSet.has(item.id));
  await writeSavedItems(next);
  return next;
}

export async function toggleSavedItem(item: SavedDigestItem): Promise<boolean> {
  const items = await readSavedItems();
  const exists = items.some((candidate) => candidate.id === item.id);
  if (exists) {
    await writeSavedItems(items.filter((candidate) => candidate.id !== item.id));
    return false;
  }
  await writeSavedItems([{ ...item, savedAt: toSavedAtLabel(new Date()) }, ...items]);
  return true;
}

export async function clearSavedItemsForTests(): Promise<void> {
  await storageRemoveItem(SAVED_ITEMS_KEY);
}
