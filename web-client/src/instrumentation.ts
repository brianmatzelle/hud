// Fix for localStorage being provided without valid implementation
// This happens when Node.js is started with --localstorage-file without a valid path
// (common in some IDE environments like Cursor)

function fixLocalStorage() {
  if (typeof globalThis.localStorage !== "undefined") {
    // Check if localStorage.getItem is a function
    if (typeof globalThis.localStorage.getItem !== "function") {
      const storage = new Map<string, string>();
      (globalThis as Record<string, unknown>).localStorage = {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
        removeItem: (key: string) => storage.delete(key),
        clear: () => storage.clear(),
        key: (index: number) => Array.from(storage.keys())[index] ?? null,
        get length() {
          return storage.size;
        },
      };
    }
  }
}

// Run immediately on module load
fixLocalStorage();

export async function register() {
  // Also run during registration in case it wasn't fixed yet
  fixLocalStorage();
}

