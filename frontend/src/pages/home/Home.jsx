import styles from "./Home.module.css";
import { Link } from "react-router-dom";
import { useContext, useState } from "react";
import { useTranslation } from "react-i18next";
import { ItemContext } from "../../context/ItemContext";
import { useCartStore } from "../../store/useCartStore";
import { useAuthStore } from "../../store/useAuthStore";
import ItemList from "../../components/itemList/ItemList";
import ItemSkeletons from "../../components/itemSkeleton/ItemSkeletons";
import Cart from "../../components/cart/Cart";
import TrackOrder from "../../components/trackOrder/TrackOrder";
import { useStoreName } from "../../hooks/useStoreName";
import { useSeo } from "../../hooks/useSeo";
import { itemsView } from "../../utils/itemsView";
export default function Home() {
  const { t } = useTranslation();
  const storeName = useStoreName();
  useSeo({
    title: t("seo.homeTitle", { name: storeName }),
    description: t("seo.homeDescription", { name: storeName }),
    path: "/",
  });
  const { itemsData, itemsLoading, itemsError, loadItems } =
    useContext(ItemContext);
  const { role } = useAuthStore();
  const cartData = useCartStore((state) => state.cartData);
  const logout = useAuthStore((state) => state.logout);
  const [openCart, setOpenCart] = useState(false);
  const [openTrackOrder, setOpenTrackOrder] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredItems =
    itemsData?.filter((item) =>
      item.itemName.toLowerCase().includes(searchTerm.toLowerCase().trim()),
    ) || [];

  // skeleton (first load), error (failed, nothing to show) or the list
  const view = itemsView({
    loading: itemsLoading,
    error: itemsError,
    count: itemsData?.length || 0,
  });

  function onClose() {
    setOpenCart(false);
  }

  function handleCloseTrackOrder() {
    setOpenTrackOrder(false);
  }

  function handleMyOrders() {
    setOpenTrackOrder(true);
  }
  return (
    <div className={styles.bodyPage}>
      {openTrackOrder && (
        <TrackOrder handleClose={handleCloseTrackOrder}></TrackOrder>
      )}
      {!!role && (
        <button
          className={`btn-global ${styles.logoutBtn}`}
          onClick={() => {
            logout();
          }}
        >
          {t("home.logout")}
        </button>
      )}

      <h1 className={styles.titlePage}><bdi>{t("home.title", { name: storeName })}</bdi></h1>
      <hr className={styles.hrAnderTitle} />
      <input
        type="text"
        placeholder={t("home.search")}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className={styles.searchInput}
      />

      <div className={styles.mainContent}>
        <div className={styles.CentralMainContent}>
          <div className={styles.welcomeIcon}>
            <img
              src="/favicon.svg"
              alt={t("home.storeIconAlt")}
            />
          </div>

          <div className={styles.actionButtons}>
            <button
              onClick={() => {
                setOpenCart(true);
              }}
              className={`${styles.btnDynamic} ${styles.btnCart} btn-global`}
            >
              {t("home.cart", { count: cartData.length })}
            </button>

            {role === "super_admin" && (
              <Link
                to="/admin/control-items"
                className={`${styles.btnDynamic} ${styles.btnAdmin}`}
              >
                {t("home.controlPanel")}
              </Link>
            )}

            {openCart && (
              <Cart onClose={onClose} setOpenCart={setOpenCart}></Cart>
            )}

            <button
              className={`${styles.btnDynamic} ${styles.btnRequests} btn-success`}
              onClick={() => {
                handleMyOrders();
              }}
            >
              {t("home.myOrders")}
            </button>
          </div>
        </div>
      </div>
      <div className={styles.itemLinks}>
        {view === "skeleton" ? (
          <ItemSkeletons />
        ) : view === "error" ? (
          <div className={styles.loadError} role="alert">
            <p>{t("home.loadError")}</p>
            <button
              type="button"
              className={styles.retryBtn}
              onClick={loadItems}
            >
              {t("home.retry")}
            </button>
          </div>
        ) : filteredItems.length > 0 ? (
          filteredItems.map((item) => <ItemList key={item._id} {...item} />)
        ) : (
          <p className={styles.noResults}>{t("home.noResults")}</p>
        )}
      </div>

      <footer className={styles.homeFooter}>
        <Link to="/policies" className={styles.policiesLink}>
          📄 {t("policies.link")}
        </Link>
      </footer>
    </div>
  );
}
