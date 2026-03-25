type StorageAdapter = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

const memoryStorage = new Map<string, string>();

let cachedAdapter: StorageAdapter | null = null;

function getNativeAdapter(): StorageAdapter | null {
  if (cachedAdapter) return cachedAdapter;
  try {
    // Dynamic require so tests can run in node without RN runtime.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const module = require('@react-native-async-storage/async-storage');
    const native = module?.default ?? module;
    if (
      native &&
      typeof native.getItem === 'function' &&
      typeof native.setItem === 'function' &&
      typeof native.removeItem === 'function'
    ) {
      const adapter: StorageAdapter = {
        getItem: native.getItem.bind(native),
        setItem: native.setItem.bind(native),
        removeItem: native.removeItem.bind(native),
      };
      cachedAdapter = adapter;
      return adapter;
    }
  } catch {
    // Ignore and use memory fallback.
  }
  return null;
}

const defaultAdapter: StorageAdapter = {
  async getItem(key: string) {
    const native = getNativeAdapter();
    if (native) {
      try {
        return await native.getItem(key);
      } catch {
        // Fallback to memory.
      }
    }
    return memoryStorage.get(key) ?? null;
  },
  async setItem(key: string, value: string) {
    const native = getNativeAdapter();
    if (native) {
      try {
        await native.setItem(key, value);
        return;
      } catch {
        // Fallback to memory.
      }
    }
    memoryStorage.set(key, value);
  },
  async removeItem(key: string) {
    const native = getNativeAdapter();
    if (native) {
      try {
        await native.removeItem(key);
        return;
      } catch {
        // Fallback to memory.
      }
    }
    memoryStorage.delete(key);
  },
};

let activeAdapter: StorageAdapter = defaultAdapter;

export async function storageGetItem(key: string): Promise<string | null> {
  return activeAdapter.getItem(key);
}

export async function storageSetItem(key: string, value: string): Promise<void> {
  await activeAdapter.setItem(key, value);
}

export async function storageRemoveItem(key: string): Promise<void> {
  await activeAdapter.removeItem(key);
}

export function setStorageAdapterForTests(adapter: StorageAdapter): void {
  activeAdapter = adapter;
}

export function resetStorageAdapterForTests(): void {
  memoryStorage.clear();
  activeAdapter = defaultAdapter;
}

