import { useEffect } from "react";
import { usePublicSettingsStore } from "../store/usePublicSettingsStore";

// The store's shipping fee per package (GET /api/store-settings/public).
// null while loading or when it could not be loaded.
export function useShippingFee() {
  const fee = usePublicSettingsStore((state) => state.shippingFeePerPackage);
  const load = usePublicSettingsStore((state) => state.load);

  useEffect(() => {
    load();
  }, [load]);

  return fee;
}
