import { useState } from "react";
import { useTranslation } from "react-i18next";
import styles from "./StoreSettings.module.css";
import { useAdminStore } from "../../store/useAdminStore";
import { formatPrice } from "../../utils/formatPrice";
import { ITEM_LIMITS } from "../../utils/constants";

const FEE_REGEX = /^\d+(\.\d{1,2})?$/; // like a price: up to 2 decimals

/*
  Shipping fee per package (super_admin). Each order pays:
  packages × this fee. 0 = free shipping.
  Backend: PUT /api/store-settings { shippingFeePerPackage }
*/
export default function ShippingFeeCard({ storeSettings }) {
  const { t } = useTranslation();
  const saveShippingFee = useAdminStore((state) => state.saveShippingFee);

  const [fee, setFee] = useState("");
  const [saving, setSaving] = useState(false);

  const current = storeSettings?.shippingFeePerPackage ?? 0;
  const text = fee.trim();
  const isValid =
    FEE_REGEX.test(text) && Number(text) <= ITEM_LIMITS.MAX_PRICE;
  const isSame = isValid && Number(text) === current;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isValid || isSame || saving) return;

    setSaving(true);
    const saved = await saveShippingFee(Number(text));
    setSaving(false);
    if (saved) setFee("");
  }

  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>📦 {t("storeSettings.shippingTitle")}</h2>
      <p className={styles.cardText}>{t("storeSettings.shippingText")}</p>

      <div className={styles.currentBox}>
        <span className={styles.currentLabel}>{t("storeSettings.currentFee")}</span>
        <strong className={styles.currentNumber}>
          {current === 0 ? t("checkout.freeShipping") : formatPrice(current)}
        </strong>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <label className={styles.fieldLabel} htmlFor="shippingFee">
          {t("storeSettings.newFee")}
        </label>
        <input
          id="shippingFee"
          type="number"
          lang="en" // English digits (0-9) in both languages
          min={0}
          step="any"
          inputMode="decimal"
          autoComplete="off"
          placeholder="20"
          value={fee}
          onChange={(e) => setFee(e.target.value)}
          className={styles.input}
        />

        {text && !isValid && (
          <p className={styles.hint}>{t("storeSettings.feeHint")}</p>
        )}
        {isSame && <p className={styles.hint}>{t("storeSettings.sameFee")}</p>}

        <button
          type="submit"
          className={styles.saveBtn}
          disabled={!isValid || isSame || saving}
        >
          {saving ? t("common.processing") : t("storeSettings.saveFee")}
        </button>
      </form>
    </section>
  );
}
