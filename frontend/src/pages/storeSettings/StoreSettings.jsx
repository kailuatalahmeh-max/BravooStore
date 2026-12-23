import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import styles from "./StoreSettings.module.css";
import { useAdminStore } from "../../store/useAdminStore";
import Loading from "../../components/loading/Loading";
import StoreNameCard from "./StoreNameCard";
import CurrencyCard from "./CurrencyCard";
import WhatsAppCard from "./WhatsAppCard";
import ShippingFeeCard from "./ShippingFeeCard";

/*
  إعدادات المتجر (super_admin فقط)، في مجموعتين:
  - المتجر: اسم المتجر، والعملة
  - الطلبات والشحن: رقم واتساب المتجر (بدونه الشراء متوقف)، ورسوم الشحن لكل طرد
  كل مجموعة بطاقتان جنباً إلى جنب (وعمود واحد على الشاشات الصغيرة).
  الباك إند: GET / PUT /api/store-settings
*/
export default function StoreSettings() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const storeSettings = useAdminStore((state) => state.storeSettings);
  const loading = useAdminStore((state) => state.storeSettingsLoading);
  const getStoreSettings = useAdminStore((state) => state.getStoreSettings);

  useEffect(() => {
    getStoreSettings();
  }, [getStoreSettings]);

  if (loading && !storeSettings) {
    return <Loading />;
  }

  return (
    <div className={styles.adminPage}>
      <header className={styles.headerSection}>
        <div>
          <h1 className={styles.titlePage}>{t("storeSettings.title")}</h1>
          <p className={styles.subTitle}>{t("storeSettings.subtitle")}</p>
        </div>

        <button
          type="button"
          className={`btn-global ${styles.btnBack}`}
          onClick={() => navigate("/admin/control-items")}
        >
          {t("common.backToDashboard")}
        </button>
      </header>

      <section className={styles.group} aria-labelledby="settingsStore">
        <h2 id="settingsStore" className={styles.groupTitle}>
          🏪 {t("storeSettings.groupStore")}
        </h2>
        <div className={styles.cardsGrid}>
          <StoreNameCard storeSettings={storeSettings} />
          <CurrencyCard storeSettings={storeSettings} />
        </div>
      </section>

      <section className={styles.group} aria-labelledby="settingsOrders">
        <h2 id="settingsOrders" className={styles.groupTitle}>
          🛒 {t("storeSettings.groupOrders")}
        </h2>
        <div className={styles.cardsGrid}>
          <WhatsAppCard storeSettings={storeSettings} />
          <ShippingFeeCard storeSettings={storeSettings} />
        </div>
      </section>
    </div>
  );
}
