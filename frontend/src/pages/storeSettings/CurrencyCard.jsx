import { useState } from "react";
import { useTranslation } from "react-i18next";
import styles from "./StoreSettings.module.css";
import { useAdminStore } from "../../store/useAdminStore";
import { CURRENCIES, DEFAULT_CURRENCY } from "../../utils/constants";

/*
  The store's currency (super_admin): the sign shown next to every price.
  It does not convert prices: after a change, edit the product prices.
  Backend: PUT /api/store-settings { currency }
*/
export default function CurrencyCard({ storeSettings }) {
  const { t } = useTranslation();
  const saveCurrency = useAdminStore((state) => state.saveCurrency);

  const current = storeSettings?.currency || DEFAULT_CURRENCY;
  const [choice, setChoice] = useState("");
  const [saving, setSaving] = useState(false);

  const selected = choice || current;
  const isSame = selected === current;
  const label = (c) => `${c.symbol} ${t(c.labelKey)}`;
  const currentCurrency = CURRENCIES.find((c) => c.value === current);

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSame || saving) return;

    setSaving(true);
    const saved = await saveCurrency(selected);
    setSaving(false);
    if (saved) setChoice("");
  }

  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>💱 {t("storeSettings.currencyTitle")}</h2>
      <p className={styles.cardText}>{t("storeSettings.currencyText")}</p>

      <div className={styles.currentBox}>
        <span className={styles.currentLabel}>{t("storeSettings.currentCurrency")}</span>
        <strong className={styles.currentNumber}>
          {currentCurrency ? label(currentCurrency) : current}
        </strong>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <label className={styles.fieldLabel} htmlFor="storeCurrency">
          {t("storeSettings.newCurrency")}
        </label>
        <select
          id="storeCurrency"
          value={selected}
          onChange={(e) => setChoice(e.target.value)}
          className={styles.select}
        >
          {CURRENCIES.map((c) => (
            <option key={c.value} value={c.value}>
              {label(c)}
            </option>
          ))}
        </select>

        {!isSame && <p className={styles.hint}>⚠️ {t("storeSettings.currencyWarning")}</p>}

        <button
          type="submit"
          className={styles.saveBtn}
          disabled={isSame || saving}
        >
          {saving ? t("common.processing") : t("storeSettings.saveCurrency")}
        </button>
      </form>
    </section>
  );
}
