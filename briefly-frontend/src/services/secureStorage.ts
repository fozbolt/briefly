type SecureStorageAdapter = {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
};

let testAdapter: SecureStorageAdapter | null = null;

async function loadSecureStore(): Promise<SecureStorageAdapter | null> {
  if (testAdapter) {
    return testAdapter;
  }

  try {
    const module = await import('expo-secure-store');
    return {
      getItemAsync: module.getItemAsync,
      setItemAsync: module.setItemAsync,
      deleteItemAsync: module.deleteItemAsync,
    };
  } catch {
    return null;
  }
}

export async function secureStoreGetItem(key: string): Promise<string | null> {
  const adapter = await loadSecureStore();
  if (!adapter) {
    return null;
  }
  return adapter.getItemAsync(key);
}

export async function secureStoreSetItem(key: string, value: string): Promise<void> {
  const adapter = await loadSecureStore();
  if (!adapter) {
    return;
  }
  await adapter.setItemAsync(key, value);
}

export async function secureStoreRemoveItem(key: string): Promise<void> {
  const adapter = await loadSecureStore();
  if (!adapter) {
    return;
  }
  await adapter.deleteItemAsync(key);
}

export function setSecureStorageAdapterForTests(adapter: SecureStorageAdapter): void {
  testAdapter = adapter;
}

export function resetSecureStorageAdapterForTests(): void {
  testAdapter = null;
}
