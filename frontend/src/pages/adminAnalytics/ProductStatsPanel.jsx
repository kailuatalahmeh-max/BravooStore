import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAdminStore } from "../../store/useAdminStore";
import { conversionText } from "../../utils/productStats";
import pageStyles from "./AdminAnalytics.module.css";
import styles from "./ProductStatsPanel.module.css";

/*
  Views, orders, conversion rate and units sold per product (super_admin).
  Private numbers: the public API never shows them.
  Backend: GET /api/dashboard/product-stats
*/
export default function ProductStatsPanel() {
  const { t } = useTranslation();
  const productStats = useAdminStore((state) => state.productStats);
  const loading = useAdminStore((state) => state.productStatsLoading);
  const getProductStats = useAdminStore((state) => state.getProductStats);

  useEffect(() => {
    getProductStats();
  }, [getProductStats]);

  return (
    <section className={`${pageStyles.bottomSection} ${styles.section}`}>
      <div className={pageStyles.panelCard}>
        <h2 className={pageStyles.panelTitle}>{t("productStats.title")}</h2>
        <p className={styles.note}>{t("productStats.note")}</p>

        {loading && !productStats ? (
          <p className={pageStyles.emptyText}>{t("productStats.loading")}</p>
        ) : !productStats?.length ? (
          <p className={pageStyles.emptyText}>{t("productStats.empty")}</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">{t("productStats.product")}</th>
                  <th scope="col">{t("productStats.views")}</th>
                  <th scope="col">{t("productStats.orders")}</th>
                  <th scope="col">{t("productStats.conversion")}</th>
                  <th scope="col">{t("productStats.unitsSold")}</th>
                </tr>
              </thead>
              <tbody>
                {productStats.map((p) => (
                  <tr key={p.itemId}>
                    <th scope="row" className={styles.name}>
                      {p.itemName}
                    </th>
                    <td>{p.views}</td>
                    <td>{p.orderCount}</td>
                    <td>
                      <strong className={styles.rate}>
                        {conversionText(p.orderCount, p.views)}
                      </strong>
                      <span className={styles.rateDetail}>
                        {t("productStats.rateDetail", {
                          orders: p.orderCount,
                          views: p.views,
                        })}
                      </span>
                    </td>
                    <td>{p.soldCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
