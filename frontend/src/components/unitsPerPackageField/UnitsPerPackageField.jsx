import { useId } from "react";
import { useTranslation } from "react-i18next";
import styles from "./UnitsPerPackageField.module.css";
import { ITEM_LIMITS } from "../../utils/constants";

// كم قطعة من المنتج بتنحط بطرد واحد (للشحن). تُستخدم في إضافة وتعديل المنتج.
// error: من validateItem (required / invalidNumber / tooLarge) أو undefined
export default function UnitsPerPackageField({
  value,
  onChange,
  error,
  inputClassName,
}) {
  const { t } = useTranslation();
  const hintId = useId();
  const max = ITEM_LIMITS.MAX_UNITS_PER_PACKAGE;

  return (
    <label className={styles.field}>
      {t("itemForm.unitsPerPackage")}
      <input
        type="number"
        lang="en" // أرقام إنجليزية (0-9) حتى في العربية
        min={1}
        max={max}
        step="1"
        required
        className={inputClassName}
        aria-describedby={hintId}
        aria-invalid={Boolean(error)}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
      <span
        id={hintId}
        className={`${styles.hint} ${error ? styles.hintError : ""}`}
      >
        {error
          ? t("itemForm.unitsPerPackageError", { max })
          : t("itemForm.unitsPerPackageHint")}
      </span>
    </label>
  );
}
