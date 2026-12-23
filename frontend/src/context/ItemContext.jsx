import { createContext, useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import i18n from "../i18n";

const ItemContext = createContext();

const apiUrl = import.meta.env.VITE_API_URL;

export default function ItemProvider({ children }) {
  const [itemsData, setItemsData] = useState([]);
  // true until the first answer; true again while Retry is loading
  const [itemsLoading, setItemsLoading] = useState(true);
  // the error message of the last failed load, or null
  const [itemsError, setItemsError] = useState(null);

  // Only the newest request may change the state (Retry while an old one is
  // still running, or the double effect in development)
  const lastRequest = useRef(0);
  // Products already on screen? Then a failed refresh keeps them and shows a toast
  const hasItems = useRef(false);
  useEffect(() => {
    hasItems.current = itemsData.length > 0;
  }, [itemsData]);

  // The request only; the state changes come in its callbacks
  const fetchItems = useCallback(() => {
    const request = ++lastRequest.current;

    axios
      .get(`${apiUrl}/api/items`)
      .then((response) => {
        if (request !== lastRequest.current) return;
        setItemsData(
          Array.isArray(response.data.itemsData) ? response.data.itemsData : [],
        );
      })
      .catch((err) => {
        if (request !== lastRequest.current) return;
        const message =
          err.response?.data?.message || i18n.t("common.fetchFailed");
        setItemsError(message);
        if (hasItems.current) toast.error(message);
      })
      .finally(() => {
        if (request === lastRequest.current) setItemsLoading(false);
      });
  }, []);

  // Retry: loading again, the old error is cleared
  const loadItems = useCallback(() => {
    setItemsLoading(true);
    setItemsError(null);
    fetchItems();
  }, [fetchItems]);

  // First load: the state already starts as "loading, no error"
  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  return (
    <ItemContext.Provider
      value={{ itemsData, setItemsData, itemsLoading, itemsError, loadItems }}
    >
      {children}
    </ItemContext.Provider>
  );
}

export { ItemContext };
