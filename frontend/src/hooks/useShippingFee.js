import { useEffect, useState } from "react";
import axios from "axios";

const apiUrl = import.meta.env.VITE_API_URL;

// One request for the whole visit: the cart and the checkout share it
let feeRequest = null;

function loadFee() {
  if (!feeRequest) {
    feeRequest = axios
      .get(`${apiUrl}/api/store-settings/public`)
      .then((res) => {
        const fee = Number(res.data?.data?.shippingFeePerPackage);
        return Number.isFinite(fee) ? fee : 0;
      })
      .catch(() => {
        feeRequest = null; // try again next time
        return null;
      });
  }
  return feeRequest;
}

// The store's shipping fee per package (GET /api/store-settings/public).
// null while loading or when it could not be loaded.
export function useShippingFee() {
  const [fee, setFee] = useState(null);

  useEffect(() => {
    let active = true;
    loadFee().then((value) => {
      if (active) setFee(value);
    });
    return () => {
      active = false;
    };
  }, []);

  return fee;
}
