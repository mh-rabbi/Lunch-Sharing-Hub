import type { Tokens } from "@/types/api";

// Access token: memory only. Refresh token: localStorage when the user chose
// "Keep me signed in", otherwise sessionStorage (cleared when the tab closes).
const KEY = "lunchshare.refresh";

let accessToken: string | null = null;

function storages(): Storage[] {
  if (typeof window === "undefined") return [];
  return [window.localStorage, window.sessionStorage];
}

function read(storage: Storage): string | null {
  try {
    return storage.getItem(KEY);
  } catch {
    return null;
  }
}

/** True when the current refresh token lives in localStorage. */
function remembered(): boolean {
  return typeof window !== "undefined" && read(window.localStorage) !== null;
}

export const tokenStore = {
  getAccess: () => accessToken,

  getRefresh(): string | null {
    for (const s of storages()) {
      const value = read(s);
      if (value) return value;
    }
    return null;
  },

  /** Save a new pair. `remember` defaults to wherever the old token lived. */
  setTokens(tokens: Tokens, remember: boolean = remembered()) {
    accessToken = tokens.accessToken;
    if (typeof window === "undefined") return;
    const [target, other] = remember
      ? [window.localStorage, window.sessionStorage]
      : [window.sessionStorage, window.localStorage];
    try {
      other.removeItem(KEY);
      target.setItem(KEY, tokens.refreshToken);
    } catch {
      // Storage blocked (private mode): session lasts until reload.
    }
  },

  clear() {
    accessToken = null;
    for (const s of storages()) {
      try {
        s.removeItem(KEY);
      } catch {
        // ignore
      }
    }
  },
};
