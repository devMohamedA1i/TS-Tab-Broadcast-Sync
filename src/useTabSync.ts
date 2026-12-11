import { useCallback, useEffect, useState } from "react";
import { TabSync, type TabMessage } from "./tabSync.js";

export function useTabSync(sync: TabSync, key: string, initialValue: unknown) {
  const [value, setValue] = useState<unknown>(() => sync.readState(key) ?? initialValue);
  const [loggedOut, setLoggedOut] = useState(false);

  useEffect(() => sync.subscribe((message: TabMessage) => {
    if (message.type === "state" && message.key === key) setValue(message.value);
    if (message.type === "logout") setLoggedOut(true);
  }), [sync, key]);

  const update = useCallback((next: unknown) => {
    setValue(next);
    sync.syncState(key, next);
  }, [sync, key]);

  const logout = useCallback(() => {
    setLoggedOut(true);
    sync.logout();
  }, [sync]);

  return { value, setValue: update, loggedOut, logout };
}
