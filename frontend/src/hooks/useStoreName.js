import { useEffect } from "react";
import { usePublicSettingsStore } from "../store/usePublicSettingsStore";
import { STORE_NAME } from "../utils/storeName";

// The store's name from Store settings, or "Bravoo Home" until one is
// saved (or while it loads)
export function useStoreName() {
  const storeName = usePublicSettingsStore((state) => state.storeName);
  const load = usePublicSettingsStore((state) => state.load);

  useEffect(() => {
    load();
  }, [load]);

  return storeName || STORE_NAME.DEFAULT;
}
