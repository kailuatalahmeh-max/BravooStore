import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import styles from "./AdminOrders.module.css";
import { useEffect } from "react";
import { useAdminStore } from "../../store/useAdminStore";
import { getDateLocale } from "../../i18n";
import { formatPrice, orderCurrency } from "../../utils/formatPrice";
import { formatPlace } from "../../utils/governorates";
import OrderShipping from "../../components/orderShipping/OrderShipping";
import { ORDER_TRANSITIONS } from "../../utils/constants";

const STATUSES = ["Pending", "Accepted", "Delivered", "Cancelled"];

// pending انتهى وقته = expired (حتى لو السيرفر لسا ما حدّثه)
function getConfirmState(confirmation) {
  const { status, expiresAt } = confirmation;
  if (status === "pending" && new Date(expiresAt) < new Date()) {
    return "expired";
  }
  return status;
}

const CONFIRM_CLASSES = {
  pending: styles.confirmPending,
  confirmed: styles.confirmConfirmed,
  expired: styles.confirmExpired,
};

export default function AdminOrders() {
  const { t } = useTranslation();
  const getOrdersData = useAdminStore((state) => state.getOrdersData);
  const ordersData = useAdminStore((state) => state.ordersData);
  const updateOrderStatus = useAdminStore((state) => state.updateOrderStatus);
  const confirmOrderManually = useAdminStore(
    (state) => state.confirmOrderManually,
  );

  useEffect(() => {
    getOrdersData();
  }, [getOrdersData]);

  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const filteredOrders = ordersData?.filter((order) => {
    const matchesStatus = statusFilter ? order.status === statusFilter : true;
    const matchesSearch =
      order.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.phoneNumber?.includes(searchTerm) ||
      order.region?.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesStatus && matchesSearch;
  });

  const countByStatus = (status) =>
    ordersData?.filter((o) => o.status === status).length || 0;

  return (
    <div className={styles.adminPage}>
      <header className={styles.headerSection}>
        <div>
          <h1 className={styles.titlePage}>{t("adminOrders.title")}</h1>
          <p className={styles.subTitle}>{t("adminOrders.subtitle")}</p>
        </div>

        <button
          type="button"
          className={`btn-global ${styles.btnBack}`}
          onClick={() => navigate("/admin/control-items")}
        >
          {t("common.backToDashboard")}
        </button>
      </header>

      <section className={styles.statsContainer}>
        <div className={`${styles.statCard} ${styles.pendingBorder}`}>
          <span className={styles.statTitle}>{t("status.Pending")}</span>
          <span className={styles.statValue}>{countByStatus("Pending")}</span>
        </div>
        <div className={`${styles.statCard} ${styles.acceptedBorder}`}>
          <span className={styles.statTitle}>{t("status.Accepted")}</span>
          <span className={styles.statValue}>{countByStatus("Accepted")}</span>
        </div>
        <div className={`${styles.statCard} ${styles.deliveredBorder}`}>
          <span className={styles.statTitle}>{t("status.Delivered")}</span>
          <span className={styles.statValue}>{countByStatus("Delivered")}</span>
        </div>
        <div className={`${styles.statCard} ${styles.cancelledBorder}`}>
          <span className={styles.statTitle}>{t("status.Cancelled")}</span>
          <span className={styles.statValue}>{countByStatus("Cancelled")}</span>
        </div>
      </section>

      <section className={styles.controlsSection}>
        <input
          type="text"
          placeholder={t("adminOrders.search")}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className={styles.searchInput}
        />

        <div className={styles.selectWrapper}>
          <select
            className={styles.select}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">{t("adminOrders.allStatuses")}</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {t(`status.${status}`)}
              </option>
            ))}
          </select>
        </div>
      </section>

      <main className={styles.mainSection}>
        {!filteredOrders || filteredOrders.length === 0 ? (
          <div className={styles.emptyState}>{t("adminOrders.empty")}</div>
        ) : (
          filteredOrders.map((order) => (
            <div key={order._id} className={styles.orderCard}>
              <div className={styles.cardHeader}>
                <div className={styles.customerDetails}>
                  <h3 className={styles.customerName}>{order.customerName}</h3>
                  <span className={styles.customerInfo} dir="ltr">
                    📞 {order.phoneNumber}
                  </span>
                  <span className={styles.customerInfo}>
                    📍 {formatPlace(order.governorate, order.region, t)}
                  </span>
                </div>

                <div className={styles.orderMeta}>
                  <span className={styles.orderDate}>
                    📅{" "}
                    {new Date(order.createdAt).toLocaleString(getDateLocale(), {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>

                  <select
                    className={`${styles.statusSelect} ${styles[order.status.toLowerCase()]}`}
                    value={order.status}
                    onChange={(e) =>
                      updateOrderStatus({
                        orderId: order._id,
                        status: e.target.value,
                      })
                    }
                  >
                    {STATUSES.map((status) => (
                      <option
                        key={status}
                        value={status}
                        // only the allowed next statuses can be picked (same rules as the backend)
                        disabled={
                          status !== order.status &&
                          !(ORDER_TRANSITIONS[order.status] || []).includes(status)
                        }
                      >
                        {t(`status.${status}`)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* تأكيد واتساب (الطلبات القديمة ما فيها confirmation) */}
              {order.confirmation && (
                <div className={styles.confirmRow}>
                  <span
                    className={`${styles.confirmBadge} ${
                      CONFIRM_CLASSES[getConfirmState(order.confirmation)]
                    }`}
                  >
                    {t(
                      `adminOrders.confirmState.${getConfirmState(order.confirmation)}`,
                    )}
                    {" · "}
                    <span dir="ltr" className={styles.confirmCode}>
                      {order.confirmation.code}
                    </span>
                  </span>

                  {getConfirmState(order.confirmation) === "pending" && (
                    <button
                      type="button"
                      className={styles.confirmBtn}
                      onClick={() => confirmOrderManually(order)}
                    >
                      {t("adminOrders.confirmButton")}
                    </button>
                  )}
                </div>
              )}

              <div className={styles.cardBody}>
                <p className={styles.itemsTitle}>{t("adminOrders.items")}</p>
                <ul className={styles.itemsList}>
                  {order.items.map((item) => (
                    <li
                      key={item._id || item.itemId}
                      className={styles.itemRow}
                    >
                      <span className={styles.itemName}>
                        {item.itemName}
                        {item.variantLabel && ` — ${item.variantLabel}`}
                      </span>
                      <span className={styles.itemQty}>
                        {t("adminOrders.qty", { count: item.quantity })}
                      </span>
                      <span className={styles.itemPrice}>
                        {formatPrice(item.itemPrice * item.quantity, orderCurrency(order))}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={styles.cardFooter}>
                <span className={styles.totalLabel}>
                  {t("adminOrders.total")}
                  <OrderShipping order={order} className={styles.shippingLine} />
                </span>
                <span className={styles.totalPrice}>
                  {formatPrice(order.totalPrice, orderCurrency(order))}
                </span>
              </div>
            </div>
          ))
        )}
      </main>
    </div>
  );
}
