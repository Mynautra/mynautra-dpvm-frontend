"use client";

import { useEffect, useState } from "react";

type Kind = "pay" | "edit" | "submit";

/**
 * Links carry their token in the URL fragment (`#token=...`) so it never reaches a server log or a
 * Referer. Read it once, keep it for this tab only, and clear the address bar.
 * `undefined` = still reading, `null` = no token on this page.
 */
export function useLinkToken(kind: Kind): string | null | undefined {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const m = window.location.hash.match(/token=([A-Za-z0-9_-]+)/);
    if (m) {
      sessionStorage.setItem(`dpvm-token-${kind}`, m[1]);
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    setToken(sessionStorage.getItem(`dpvm-token-${kind}`));
  }, [kind]);
  return token;
}
