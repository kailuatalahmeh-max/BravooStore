import { useState } from "react";
import { useTranslation } from "react-i18next";
import styles from "./StoreSettings.module.css";
import { useAdminStore } from "../../store/useAdminStore";
import { checkContactHours, formatContactHours } from "../../utils/contactHours";

/*
  Contact hours (super_admin): two times, "from" and "to", or none (null).
  Customers see them under "Contact support" in "My orders".
  Backend: PUT /api/store-settings { contactHours: { from, to } | null }
*/
export default function ContactHoursCard({ storeSettings }) {
  const { t } = useTranslation();
  const saveContactHours = useAdminStore((state) => state.saveContactHours);

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [saving, setSaving] = useState(false);

  const current = storeSettings?.contactHours || null;
  const touched = Boolean(from || to);
  const problem = checkContactHours(from, to);
  const isSame = !problem && current?.from === from && current?.to === to;

  async function save(hours) {
    setSaving(true);
    const saved = await saveContactHours(hours);
    setSaving(false);
    if (saved) {
      setFrom("");
      setTo("");
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (problem || isSame || saving) return;
    save({ from, to });
  }

  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>🕘 {t("storeSettings.hoursTitle")}</h2>
      <p className={styles.cardText}>{t("storeSettings.hoursText")}</p>

      <div className={styles.currentBox}>
        <span className={styles.currentLabel}>{t("storeSettings.currentHours")}</span>
        {current ? (
          <strong className={styles.currentNumber} dir="ltr">
            {formatContactHours(current)}
          </strong>
        ) : (
          <strong className={styles.currentEmpty}>{t("storeSettings.noHours")}</strong>
        )}
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.timeRow}>
          <label className={styles.timeField}>
            <span className={styles.fieldLabel}>{t("storeSettings.hoursFrom")}</span>
            <input
              type="time"
              lang="en"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className={styles.input}
            />
          </label>
          <label className={styles.timeField}>
            <span className={styles.fieldLabel}>{t("storeSettings.hoursTo")}</span>
            <input
              type="time"
              lang="en"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className={styles.input}
            />
          </label>
        </div>

        {touched && problem && (
          <p className={styles.hint}>{t(`storeSettings.hoursHint.${problem}`)}</p>
        )}
        {isSame && <p className={styles.hint}>{t("storeSettings.sameHours")}</p>}

        <button
          type="submit"
          className={styles.saveBtn}
          disabled={Boolean(problem) || isSame || saving}
        >
          {saving ? t("common.processing") : t("storeSettings.saveHours")}
        </button>
        {current && (
          <button
            type="button"
            className={styles.removeBtn}
            disabled={saving}
            onClick={() => save(null)}
          >
            {t("storeSettings.removeHours")}
          </button>
        )}
      </form>
    </section>
  );
}
