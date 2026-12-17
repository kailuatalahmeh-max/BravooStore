import { useEffect } from "react";
import axios from "axios";
import { useCartStore } from "../store/useCartStore";

const apiUrl = import.meta.env.VITE_API_URL;

// Products already sent in this visit: no second request when the customer
// comes back to the same page (or React runs the effect twice in dev)
const sent = new Set();

// The product page was opened: POST /api/items/:id/views { guestId }.
// The server counts it once per guestId per day; the number is private
// (admins see it in the analytics page). A failed call is ignored.
export function useRecordItemView(itemId, ready) {
  useEffect(() => {
    if (!ready || !itemId || sent.has(itemId)) return;
    sent.add(itemId);

    // The page's effect can run before App's, on the very first visit
    useCartStore.getState().initGuestId();
    const guestId = localStorage.getItem("guestId");

    axios
      .post(`${apiUrl}/api/items/${itemId}/views`, { guestId })
      .catch(() => {
        sent.delete(itemId); // try again next time the page opens
      });
  }, [itemId, ready]);
}
