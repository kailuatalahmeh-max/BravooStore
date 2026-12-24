import { useState } from "react";
import { useTranslation } from "react-i18next";
import styles from "./StoreSettings.module.css";
import { useAdminStore } from "../../store/useAdminStore";
import {
  GOVERNORATES,
  DEFAULT_DELIVERY_AREA,
  deliveryCities,
  cleanDeliveryArea,
  checkDeliveryArea,
  sameDeliveryArea,
} from "../../utils/governorates";

/*
  Delivery area (super_admin): the governorates the store delivers to, then
  their cities. Customers pick a governorate, then a city, only from this
  area at checkout, and each order saves both.
  Until one is saved: all of Hebron's towns. "48 Areas" is off until ticked.
  Backend: PUT /api/store-settings { deliveryArea: [{ governorate, cities }] }
*/
export default function DeliveryAreaCard({ storeSettings }) {
  const { t } = useTranslation();
  const saveDeliveryArea = useAdminStore((state) => state.saveDeliveryArea);

  const current = storeSettings?.deliveryArea || DEFAULT_DELIVERY_AREA;
  // null = no change yet (the lists show the current area)
  const [draft, setDraft] = useState(null);
  // the governorates whose city lists are open
  const [open, setOpen] = useState([]);
  const [saving, setSaving] = useState(false);

  const area = draft ?? current;
  const problem = checkDeliveryArea(area);
  const changed = draft !== null && !sameDeliveryArea(draft, current);

  // Set the cities of one governorate (the others stay as they are)
  function setCities(governorate, cities) {
    const others = area.filter((zone) => zone.governorate !== governorate);
    setDraft(cleanDeliveryArea([...others, { governorate, cities }]));
  }

  function toggleCity(governorate, city) {
    const cities = deliveryCities(area, governorate);
    setCities(
      governorate,
      cities.includes(city) ? cities.filter((c) => c !== city) : [...cities, city],
    );
  }

  function toggleOpen(governorate) {
    setOpen((list) =>
      list.includes(governorate)
        ? list.filter((g) => g !== governorate)
        : [...list, governorate],
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (problem || !changed || saving) return;
    setSaving(true);
    const saved = await saveDeliveryArea(cleanDeliveryArea(draft));
    setSaving(false);
    if (saved) setDraft(null);
  }

  return (
    <section className={`${styles.card} ${styles.cardWide}`}>
      <h2 className={styles.cardTitle}>🚚 {t("storeSettings.areaTitle")}</h2>
      <p className={styles.cardText}>{t("storeSettings.areaText")}</p>

      <div className={styles.currentBox}>
        <span className={styles.currentLabel}>{t("storeSettings.currentArea")}</span>
        <ul className={styles.areaSummary}>
          {current.map((zone) => (
            <li key={zone.governorate}>
              <strong>{t(`governorates.${zone.governorate}`)}</strong>
              {": "}
              {zone.cities.length ===
              GOVERNORATES.find((g) => g.value === zone.governorate)?.cities.length
                ? t("storeSettings.allCities", { count: zone.cities.length })
                : zone.cities.map((c) => t(`cities.${c}`)).join(t("storeSettings.listSeparator"))}
            </li>
          ))}
        </ul>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <ul className={styles.areaList}>
          {GOVERNORATES.map((g) => {
            const chosen = deliveryCities(area, g.value);
            const all = chosen.length === g.cities.length;
            const some = chosen.length > 0 && !all;
            const isOpen = open.includes(g.value);
            return (
              <li key={g.value} className={styles.areaRow}>
                <div className={styles.areaHead}>
                  <label className={styles.checkLabel}>
                    <input
                      type="checkbox"
                      checked={all}
                      ref={(el) => {
                        if (el) el.indeterminate = some;
                      }}
                      onChange={() => setCities(g.value, all ? [] : g.cities)}
                    />
                    <span className={styles.areaName}>
                      {t(`governorates.${g.value}`)}
                    </span>
                  </label>
                  <span className={styles.areaCount}>
                    {chosen.length}/{g.cities.length}
                  </span>
                  <button
                    type="button"
                    className={styles.areaToggle}
                    aria-expanded={isOpen}
                    onClick={() => toggleOpen(g.value)}
                  >
                    {isOpen ? t("storeSettings.hideCities") : t("storeSettings.showCities")}
                  </button>
                </div>

                {isOpen && (
                  <div className={styles.cityGrid}>
                    {g.cities.map((city) => (
                      <label key={city} className={styles.checkLabel}>
                        <input
                          type="checkbox"
                          checked={chosen.includes(city)}
                          onChange={() => toggleCity(g.value, city)}
                        />
                        <span>{t(`cities.${city}`)}</span>
                      </label>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        {draft !== null && problem && (
          <p className={styles.hint}>{t(`storeSettings.areaHint.${problem}`)}</p>
        )}

        <button
          type="submit"
          className={styles.saveBtn}
          disabled={Boolean(problem) || !changed || saving}
        >
          {saving ? t("common.processing") : t("storeSettings.saveArea")}
        </button>
        {changed && (
          <button
            type="button"
            className={styles.removeBtn}
            disabled={saving}
            onClick={() => setDraft(null)}
          >
            {t("storeSettings.cancelAreaChanges")}
          </button>
        )}
      </form>
    </section>
  );
}
