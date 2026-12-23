import { useState } from "react";
import { useTranslation } from "react-i18next";
import styles from "./StoreSettings.module.css";
import { useAdminStore } from "../../store/useAdminStore";
import { cleanStoreName, STORE_NAME } from "../../utils/storeName";

/*
  The store's name (super_admin). Shown on the home page title,
  the browser tab and the WhatsApp confirm message.
  Backend: PUT /api/store-settings { storeName }
*/
export default function StoreNameCard({ storeSettings }) {
  const { t } = useTranslation();
  const saveStoreName = useAdminStore((state) => state.saveStoreName);

  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const current = storeSettings?.storeName || STORE_NAME.DEFAULT;
  const clean = cleanStoreName(name);
  const isSame = clean !== null && clean === current;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!clean || isSame || saving) return;

    setSaving(true);
    const saved = await saveStoreName(clean);
    setSaving(false);
    if (saved) setName("");
  }

  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>🏠 {t("storeSettings.nameTitle")}</h2>
      <p className={styles.cardText}>{t("storeSettings.nameText")}</p>

      <div className={styles.currentBox}>
        <span className={styles.currentLabel}>{t("storeSettings.currentName")}</span>
        <strong className={styles.currentNumber} dir="auto">
          {current}
        </strong>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <label className={styles.fieldLabel} htmlFor="storeName">
          {t("storeSettings.newName")}
        </label>
        <input
          id="storeName"
          type="text"
          dir="auto"
          autoComplete="off"
          placeholder={STORE_NAME.DEFAULT}
          maxLength={STORE_NAME.MAX_LENGTH + 10} // spaces are cleaned before the check
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={styles.input}
        />

        {name.trim() && !clean && (
          <p className={styles.hint}>
            {t("storeSettings.nameHint", {
              min: STORE_NAME.MIN_LENGTH,
              max: STORE_NAME.MAX_LENGTH,
            })}
          </p>
        )}
        {isSame && <p className={styles.hint}>{t("storeSettings.sameName")}</p>}

        <button
          type="submit"
          className={styles.saveBtn}
          disabled={!clean || isSame || saving}
        >
          {saving ? t("common.processing") : t("storeSettings.saveName")}
        </button>
      </form>
    </section>
  );
}
