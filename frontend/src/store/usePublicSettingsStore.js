import { create } from "zustand";
import axios from "axios";
import { setCurrency } from "../utils/formatPrice";
import { DEFAULT_CURRENCY } from "../utils/constants";
import { DEFAULT_DELIVERY_AREA } from "../utils/governorates";

const apiUrl = import.meta.env.VITE_API_URL;

/*
  The public store settings (GET /api/store-settings/public), loaded once
  for the whole visit: the store name (home page title, browser tab),
  the currency (the sign next to prices), the shipping fee per
  package (cart and checkout total), and the WhatsApp number and
  contact hours ("Contact support" in "My orders"), and the delivery area
  (the governorate and city lists at checkout).
  If the request fails (status "error"), the next page that needs them tries
  again.
*/
export const usePublicSettingsStore = create((set, get) => ({
  storeName: null, // null = not loaded or not saved → STORE_NAME.DEFAULT
  shippingFeePerPackage: null, // null = not loaded (the total waits for it)
  currency: DEFAULT_CURRENCY,
  whatsappNumber: null, // null = not loaded or not saved
  contactHours: null, // { from, to } or null (not set)
  deliveryArea: DEFAULT_DELIVERY_AREA, // [{ governorate, cities }]
  status: "idle", // idle | loading | loaded | error

  load: () => {
    const { status } = get();
    if (status === "loading" || status === "loaded") return;
    set({ status: "loading" });
    axios
      .get(`${apiUrl}/api/store-settings/public`)
      .then((res) => {
        const data = res.data?.data || {};
        const fee = Number(data.shippingFeePerPackage);
        const currency = data.currency || DEFAULT_CURRENCY;
        setCurrency(currency);
        set({
          storeName: data.storeName || null,
          currency,
          whatsappNumber: data.whatsappNumber || null,
          contactHours: data.contactHours || null,
          deliveryArea: Array.isArray(data.deliveryArea) && data.deliveryArea.length > 0
            ? data.deliveryArea
            : DEFAULT_DELIVERY_AREA,
          shippingFeePerPackage: Number.isFinite(fee) ? fee : 0,
          status: "loaded",
        });
      })
      .catch(() => set({ status: "error" }));
  },

  // After the super_admin saves a new name: show it right away
  setStoreName: (storeName) => set({ storeName }),

  // After the super_admin saves a new delivery area
  setDeliveryArea: (deliveryArea) => set({ deliveryArea }),

  // After the super_admin saves new contact hours (or removes them)
  setContactHours: (contactHours) => set({ contactHours }),

  // After the super_admin saves a new currency: prices change right away
  setStoreCurrency: (currency) => {
    setCurrency(currency);
    set({ currency });
  },
}));
