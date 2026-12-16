import { useTranslation } from "react-i18next";
import styles from "./VariantsEditor.module.css";
import {
  VARIANT_LIMITS,
  validateVariantForm,
  variantTable,
} from "../../utils/variantForm";

// The variants section of the add/edit product forms.
// value: the variant form (see utils/variantForm.js); onChange(newValue).
export default function VariantsEditor({ value, onChange, inputClassName }) {
  const { t } = useTranslation();
  const table = variantTable(value);
  const error = validateVariantForm(value);

  const setOption = (index, field, text) =>
    onChange({
      ...value,
      options: value.options.map((o, i) =>
        i === index ? { ...o, [field]: text } : o,
      ),
    });

  const setRow = (row, field, fieldValue) =>
    onChange({
      ...value,
      rows: {
        ...value.rows,
        [row.key]: {
          _id: row._id,
          price: row.price,
          quantity: row.quantity,
          images: row.images,
          included: row.included,
          [field]: fieldValue,
        },
      },
    });

  // The first row's price and stock, copied to every row that is made
  const copyFirstRow = () => {
    const first = table.find((row) => row.included);
    if (!first) return;
    const rows = { ...value.rows };
    for (const row of table) {
      if (!row.included) continue;
      rows[row.key] = {
        _id: row._id,
        images: row.images,
        included: true,
        price: first.price,
        quantity: first.quantity,
      };
    }
    onChange({ ...value, rows });
  };

  return (
    <fieldset className={styles.section}>
      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={value.enabled}
          onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
        />
        {t("variants.enable")}
      </label>

      {value.enabled && (
        <>
          <p className={styles.hint}>{t("variants.hint")}</p>

          {value.options.map((option, index) => (
            <div key={index} className={styles.optionRow}>
              <input
                type="text"
                className={inputClassName}
                aria-label={t("variants.optionName")}
                placeholder={t("variants.optionNamePlaceholder")}
                maxLength={VARIANT_LIMITS.MAX_OPTION_NAME}
                value={option.name}
                onChange={(e) => setOption(index, "name", e.target.value)}
              />
              <input
                type="text"
                className={inputClassName}
                aria-label={t("variants.optionValues")}
                placeholder={t("variants.optionValuesPlaceholder")}
                value={option.values}
                onChange={(e) => setOption(index, "values", e.target.value)}
              />
              {value.options.length > 1 && (
                <button
                  type="button"
                  className={styles.removeBtn}
                  aria-label={t("variants.removeOption")}
                  onClick={() =>
                    onChange({
                      ...value,
                      options: value.options.filter((_, i) => i !== index),
                    })
                  }
                >
                  ✕
                </button>
              )}
            </div>
          ))}

          {value.options.length < VARIANT_LIMITS.MAX_OPTIONS && (
            <button
              type="button"
              className={styles.addBtn}
              onClick={() =>
                onChange({
                  ...value,
                  options: [...value.options, { name: "", values: "" }],
                })
              }
            >
              {t("variants.addOption")}
            </button>
          )}

          {table.length > 0 && (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{t("variants.made")}</th>
                    <th>{t("variants.variant")}</th>
                    <th>{t("variants.price")}</th>
                    <th>{t("variants.quantity")}</th>
                  </tr>
                </thead>
                <tbody>
                  {table.map((row) => (
                    <tr
                      key={row.key}
                      className={row.included ? "" : styles.notMade}
                    >
                      <td>
                        <input
                          type="checkbox"
                          aria-label={t("variants.madeLabel", {
                            name: row.label,
                          })}
                          checked={row.included}
                          onChange={(e) =>
                            setRow(row, "included", e.target.checked)
                          }
                        />
                      </td>
                      <td className={styles.label}>{row.label}</td>
                      <td>
                        <input
                          type="number"
                          lang="en"
                          step="any"
                          min="0"
                          className={`${inputClassName} ${styles.numberInput}`}
                          aria-label={t("variants.priceOf", { name: row.label })}
                          disabled={!row.included}
                          value={row.price}
                          onChange={(e) => setRow(row, "price", e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          lang="en"
                          step="1"
                          min="0"
                          className={`${inputClassName} ${styles.numberInput}`}
                          aria-label={t("variants.quantityOf", {
                            name: row.label,
                          })}
                          disabled={!row.included}
                          value={row.quantity}
                          onChange={(e) =>
                            setRow(row, "quantity", e.target.value)
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {table.length > 1 && (
                <button
                  type="button"
                  className={styles.addBtn}
                  onClick={copyFirstRow}
                >
                  {t("variants.copyFirst")}
                </button>
              )}
            </div>
          )}

          {error && (
            <p className={styles.error} role="alert">
              {t(`variants.errors.${error}`, VARIANT_LIMITS)}
            </p>
          )}
        </>
      )}
    </fieldset>
  );
}
